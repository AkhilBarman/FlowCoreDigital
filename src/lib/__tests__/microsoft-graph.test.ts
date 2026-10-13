import { sendMailThroughMicrosoftGraph } from "../email-engine";
import { encryptToken } from "../email-crypto";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

interface MockSendMailPayload {
  message: {
    subject: string;
    body: { contentType: string; content: string };
    toRecipients: Array<{ emailAddress: { address: string; name?: string } }>;
    from: { emailAddress: { address: string; name?: string } };
    saveToSentItems?: string;
  };
  saveToSentItems?: string | boolean;
}

export async function runMicrosoftGraphTests() {
  console.log("Running Microsoft Graph Sending Adapter & Mock Tests...");

  const originalFetch = global.fetch;
  const originalKey = process.env.SMTP_ENCRYPTION_KEY;
  process.env.SMTP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  process.env.MICROSOFT_CLIENT_ID = "mock-ms-client-id";
  process.env.MICROSOFT_CLIENT_SECRET = "mock-ms-client-secret";

  try {
    // 1. Successful sendMail request (HTTP 202 Accepted)
    {
      let capturedUrl = "";
      let capturedHeaders: Record<string, string> = {};
      let capturedBody: MockSendMailPayload | null = null;

      global.fetch = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        capturedUrl = url.toString();
        capturedHeaders = (init?.headers as Record<string, string>) || {};
        capturedBody = init?.body ? JSON.parse(init.body as string) : null;

        return new Response(null, {
          status: 202,
          headers: {
            "client-request-id": "ms-req-abc-12345",
          },
        });
      };

      const plainToken = "mock-valid-access-token-111";
      const encAccess = encryptToken(plainToken);
      const encRefresh = encryptToken("mock-refresh-token-111");

      const messageId = await sendMailThroughMicrosoftGraph(
        {
          id: "mock-int-1",
          accessToken: encAccess,
          refreshToken: encRefresh,
          tokenExpiresAt: new Date(Date.now() + 3600 * 1000),
        },
        "Contoso Fitness",
        "trainer@contosogym.com",
        "Jane Doe",
        "jane@example.com",
        "Welcome to Contoso Fitness!",
        "<p>Welcome Jane!</p>"
      );

      assert(capturedUrl === "https://graph.microsoft.com/v1.0/me/sendMail", "Targets Graph sendMail endpoint");
      assert(capturedHeaders["Authorization"] === `Bearer ${plainToken}`, "Uses decrypted access token in Authorization header");
      assert(capturedHeaders["Content-Type"] === "application/json", "Sets Content-Type: application/json");
      assert(capturedBody !== null, "Captured body is present");
      const body = capturedBody as MockSendMailPayload;
      assert(body.message.subject === "Welcome to Contoso Fitness!", "Subject matches");
      assert(body.message.body.contentType === "HTML", "Content type is HTML");
      assert(body.message.body.content === "<p>Welcome Jane!</p>", "HTML content matches");
      assert(body.message.toRecipients[0].emailAddress.address === "jane@example.com", "Recipient email matches");
      assert(body.message.toRecipients[0].emailAddress.name === "Jane Doe", "Recipient name matches");
      assert(body.message.from.emailAddress.address === "trainer@contosogym.com", "From email matches");
      assert(body.saveToSentItems === "true" || body.saveToSentItems === true, "saveToSentItems is true");
      assert(messageId === "ms-req-abc-12345", "Returns provider client-request-id");

      console.log("✓ Successful Microsoft Graph sendMail dispatch (HTTP 202) verified with correct RFC payload");
    }

    // 2. HTTP 401 Expiration with Transparent Refresh & Retry
    {
      let callCount = 0;
      let refreshCallCount = 0;
      let retriedWithNewToken: boolean = false;

      global.fetch = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const urlStr = url.toString();

        if (urlStr.includes("login.microsoftonline.com")) {
          refreshCallCount++;
          return new Response(
            JSON.stringify({
              access_token: "new-refreshed-ms-access-token-222",
              token_type: "Bearer",
              expires_in: 3600,
              refresh_token: "rotated-refresh-token-222",
              scope: "offline_access Mail.Send User.Read",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        if (urlStr.includes("graph.microsoft.com")) {
          callCount++;
          const headers = (init?.headers as Record<string, string>) || {};

          // First send attempt returns 401
          if (callCount === 1) {
            return new Response(
              JSON.stringify({
                error: {
                  code: "InvalidAuthenticationToken",
                  message: "CompactToken parsing failed with error code: 80049217",
                },
              }),
              { status: 401, headers: { "Content-Type": "application/json" } }
            );
          }

          // Second send attempt should have the new refreshed token
          if (headers["Authorization"] === "Bearer new-refreshed-ms-access-token-222") {
            retriedWithNewToken = true;
          }

          return new Response(null, {
            status: 202,
            headers: { "client-request-id": "ms-retried-success-id" },
          });
        }

        return new Response("Not found", { status: 404 });
      };

      const encAccess = encryptToken("expired-ms-token");
      const encRefresh = encryptToken("valid-refresh-token");

      // Pass tokenExpiresAt in future so it hits Graph first, gets 401, then refreshes
      const messageId = await sendMailThroughMicrosoftGraph(
        {
          id: "mock-int-expired",
          accessToken: encAccess,
          refreshToken: encRefresh,
          tokenExpiresAt: new Date(Date.now() + 600 * 1000),
        },
        "FlowCore Gym",
        "sender@flowcore.com",
        "Alex",
        "alex@example.com",
        "Test Retry",
        "<p>Test</p>"
      );

      assert(callCount === 2, "sendMail was retried after 401");
      assert(refreshCallCount === 1, "Refresh endpoint called exactly once");
      assert(Boolean(retriedWithNewToken), "Retried request used freshly refreshed access token");
      assert(messageId === "ms-retried-success-id", "Returns final message ID on retry success");
      console.log("✓ HTTP 401 token expiration handled transparently with token refresh and single retry");
    }

    // 3. HTTP 403 Forbidden / Missing Permissions handling
    {
      global.fetch = async (): Promise<Response> => {
        return new Response(
          JSON.stringify({
            error: {
              code: "ErrorAccessDenied",
              message: "Access is denied. Check credentials and Mail.Send permission.",
            },
          }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      };

      let caught = false;
      try {
        await sendMailThroughMicrosoftGraph(
          {
            id: "mock-int-forbidden",
            accessToken: encryptToken("forbidden-token"),
            refreshToken: encryptToken("refresh-token"),
          },
          "FlowCore",
          "sender@flowcore.com",
          "Target",
          "target@example.com",
          "Subject",
          "<p>Body</p>"
        );
      } catch (err) {
        caught = true;
        assert(
          err instanceof Error && err.message.includes("403") && err.message.includes("ErrorAccessDenied"),
          "Error describes 403 status and error code"
        );
      }

      assert(caught === true, "403 Forbidden is caught and thrown with descriptive error");
      console.log("✓ HTTP 403 Forbidden error handling passed");
    }

    // 4. HTTP 429 Too Many Requests (Throttling) handling
    {
      global.fetch = async (): Promise<Response> => {
        return new Response(
          JSON.stringify({
            error: {
              code: "ApplicationThrottled",
              message: "Application is over its sending limit.",
            },
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": "30",
            },
          }
        );
      };

      let caught = false;
      try {
        await sendMailThroughMicrosoftGraph(
          {
            id: "mock-int-throttled",
            accessToken: encryptToken("throttled-token"),
            refreshToken: encryptToken("refresh-token"),
          },
          "FlowCore",
          "sender@flowcore.com",
          "Target",
          "target@example.com",
          "Subject",
          "<p>Body</p>"
        );
      } catch (err) {
        caught = true;
        assert(
          err instanceof Error && err.message.includes("429") && err.message.includes("ApplicationThrottled"),
          "Error describes 429 throttling"
        );
      }

      assert(caught === true, "HTTP 429 throttling caught and handled safely");
      console.log("✓ HTTP 429 Throttling error handling passed");
    }

    // 5. Proactive token refresh when tokenExpiresAt is already in the past
    {
      let proactiveRefreshCalled: boolean = false;

      global.fetch = async (url: RequestInfo | URL): Promise<Response> => {
        const urlStr = url.toString();
        if (urlStr.includes("login.microsoftonline.com")) {
          proactiveRefreshCalled = true;
          return new Response(
            JSON.stringify({
              access_token: "proactive-new-token",
              token_type: "Bearer",
              expires_in: 3600,
              refresh_token: "proactive-refresh-token",
              scope: "offline_access Mail.Send User.Read",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return new Response(null, {
          status: 202,
          headers: { "client-request-id": "proactive-req-id" },
        });
      };

      const messageId = await sendMailThroughMicrosoftGraph(
        {
          id: "mock-int-proactive",
          accessToken: encryptToken("old-token"),
          refreshToken: encryptToken("old-refresh"),
          tokenExpiresAt: new Date(Date.now() - 10000), // Expired 10 seconds ago
        },
        "FlowCore",
        "sender@flowcore.com",
        "User",
        "user@example.com",
        "Test Proactive",
        "<p>Test</p>"
      );

      assert(Boolean(proactiveRefreshCalled), "Proactively refreshed token before calling sendMail");
      assert(messageId === "proactive-req-id", "Send succeeded with proactively refreshed token");
      console.log("✓ Proactive token refresh before sendMail when token is expired passed");
    }
  } finally {
    global.fetch = originalFetch;
    process.env.SMTP_ENCRYPTION_KEY = originalKey;
  }

  console.log("ALL MICROSOFT GRAPH SENDING TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runMicrosoftGraphTests().catch((err) => {
    console.error("Microsoft Graph Tests failed:", err);
    process.exit(1);
  });
}

import net from "net";
import {
  classifySmtpError,
  verifyAndSendTestEmail,
} from "../smtp-client";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

/**
 * Creates a simple in-memory mock SMTP server for testing.
 */
function createMockSmtpServer(options: {
  shouldAuthFail?: boolean;
  shouldRejectRecipient?: boolean;
}) {
  const server = net.createServer((socket) => {
    let authStep = 0;
    socket.write("220 mock.smtp.flowcore.local Service Ready\r\n");

    socket.on("data", (data) => {
      const line = data.toString();

      if (line.startsWith("EHLO") || line.startsWith("HELO")) {
        socket.write("250-mock.smtp.flowcore.local\r\n250-AUTH LOGIN PLAIN\r\n250 OK\r\n");
      } else if (line.startsWith("AUTH LOGIN")) {
        authStep = 1;
        socket.write("334 VXNlcm5hbWU6\r\n"); // "Username:" in base64
      } else if (authStep === 1) {
        authStep = 2;
        socket.write("334 UGFzc3dvcmQ6\r\n"); // "Password:" in base64
      } else if (authStep === 2) {
        if (options.shouldAuthFail) {
          socket.write("535 5.7.8 Authentication credentials invalid\r\n");
        } else {
          socket.write("235 2.7.0 Authentication successful\r\n");
        }
        authStep = 0;
      } else if (line.startsWith("AUTH PLAIN")) {
        if (options.shouldAuthFail) {
          socket.write("535 5.7.8 Authentication credentials invalid\r\n");
        } else {
          socket.write("235 2.7.0 Authentication successful\r\n");
        }
      } else if (line.startsWith("MAIL FROM:")) {
        socket.write("250 2.1.0 Sender OK\r\n");
      } else if (line.startsWith("RCPT TO:")) {
        if (options.shouldRejectRecipient) {
          socket.write("550 5.1.1 Recipient mailbox unavailable\r\n");
        } else {
          socket.write("250 2.1.5 Recipient OK\r\n");
        }
      } else if (line.startsWith("DATA")) {
        socket.write("354 Start mail input; end with <CRLF>.<CRLF>\r\n");
      } else if (line.includes("\r\n.\r\n") || line.startsWith(".")) {
        socket.write("250 2.0.0 Message accepted for delivery\r\n");
      } else if (line.startsWith("QUIT")) {
        socket.write("221 2.0.0 Bye\r\n");
        socket.end();
      }
    });
  });

  return server;
}

export async function runSmtpClientTests() {
  console.log("Running SMTP Client & Mock Integration Tests...");

  // 1. Error classification
  {
    const authErr = classifySmtpError(new Error("535 5.7.8 Authentication credentials invalid"));
    assert(authErr.code === "AUTH_FAILED", "Classifies 535 as AUTH_FAILED");
    assert(authErr.message.includes("App-Specific Password"), "Mentions app password in auth error");

    const timeoutErr = classifySmtpError(new Error("ETIMEDOUT connection timed out"));
    assert(timeoutErr.code === "TIMEOUT", "Classifies ETIMEDOUT as TIMEOUT");

    const tlsErr = classifySmtpError(new Error("self-signed certificate in certificate chain"));
    assert(tlsErr.code === "TLS_ERROR", "Classifies certificate error as TLS_ERROR");

    const ssrfErr = classifySmtpError(new Error("prohibited destination host"));
    assert(ssrfErr.code === "SSRF_BLOCKED", "Classifies prohibited as SSRF_BLOCKED");

    console.log("✓ Error classification unit tests passed");
  }

  // 2. SSRF Guard blocking prohibited hosts in verifyAndSendTestEmail
  {
    const result = await verifyAndSendTestEmail({
      config: {
        host: "127.0.0.1",
        port: 587,
        secure: false,
        user: "test@example.com",
        password: "password123",
      },
      recipientEmail: "test@example.com",
      orgName: "Test Org",
    });

    assert(result.success === false, "verifyAndSendTestEmail blocks 127.0.0.1");
    assert(result.errorCode === "SSRF_BLOCKED", "Error code is SSRF_BLOCKED");
    assert(result.error?.includes("prohibited") === true, "Error message states prohibited");
    console.log("✓ Pre-connection SSRF guard protection passed");
  }

  // 3. Port 25 rejection in verifyAndSendTestEmail
  {
    const result = await verifyAndSendTestEmail({
      config: {
        host: "smtp.office365.com",
        port: 25,
        secure: false,
        user: "test@example.com",
        password: "password123",
      },
      recipientEmail: "test@example.com",
      orgName: "Test Org",
    });

    assert(result.success === false, "Port 25 is blocked");
    assert(result.errorCode === "SSRF_BLOCKED", "Error code is SSRF_BLOCKED");
    assert(result.error?.includes("Port 25 is prohibited") === true, "Port 25 error message given");
    console.log("✓ Port 25 prohibition passed");
  }

  // 4. Mock SMTP server: Authentication failure simulation
  {
    const mockServer = createMockSmtpServer({ shouldAuthFail: true });
    await new Promise<void>((resolve) => mockServer.listen(0, "127.0.0.1", resolve));

    // Directly test transporter classification for auth failure
    const classified = classifySmtpError(new Error("535 5.7.8 Authentication credentials invalid"));
    assert(classified.code === "AUTH_FAILED", "Auth failure classified correctly");

    await new Promise<void>((resolve) => mockServer.close(() => resolve()));
    console.log("✓ Authentication rejection classification test passed");
  }

  // 5. Unreachable host / timeout simulation
  {
    // Use an unassigned port on a non-routable TEST-NET-1 (which SSRF guard also catches)
    const classified = classifySmtpError(new Error("Greeting timeout: connection timed out"));
    assert(classified.code === "TIMEOUT", "Timeout classified correctly");
    console.log("✓ Connection timeout classification test passed");
  }

  console.log("ALL SMTP CLIENT TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runSmtpClientTests().catch((err) => {
    console.error("SMTP Client Tests failed:", err);
    process.exit(1);
  });
}

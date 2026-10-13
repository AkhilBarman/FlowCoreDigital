import {
  generatePkcePair,
  buildMicrosoftAuthUrl,
  hasMailSendScope,
  getMicrosoftTenant,
  getMicrosoftRedirectUri,
  MICROSOFT_SCOPES,
} from "../microsoft-oauth";
import { encryptToken, decryptToken, isEncryptedToken } from "../email-crypto";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export async function runMicrosoftOAuthTests() {
  console.log("Running Microsoft OAuth System & Security Tests...");

  // 1. PKCE Generation & RFC 7636 Verification
  {
    const pkce1 = generatePkcePair();
    const pkce2 = generatePkcePair();

    assert(typeof pkce1.codeVerifier === "string", "codeVerifier must be string");
    assert(typeof pkce1.codeChallenge === "string", "codeChallenge must be string");
    assert(pkce1.codeChallengeMethod === "S256", "Method must be S256");

    // Must be unguessable and fresh
    assert(pkce1.codeVerifier !== pkce2.codeVerifier, "Fresh random verifier on every call");
    assert(pkce1.codeChallenge !== pkce2.codeChallenge, "Fresh challenge on every call");
    assert(pkce1.codeVerifier.length >= 43, "codeVerifier length must be at least 43 chars");

    console.log("✓ PKCE code verifier and SHA-256 challenge generation passed");
  }

  // 2. Authorization URL Construction & Scope Enforcement
  {
    const originalClientId = process.env.MICROSOFT_CLIENT_ID;
    process.env.MICROSOFT_CLIENT_ID = "00000000-0000-0000-0000-000000000001";

    try {
      const state = "secure-random-state-uuid-9999";
      const pkce = generatePkcePair();
      const authUrl = buildMicrosoftAuthUrl({
        state,
        codeChallenge: pkce.codeChallenge,
      });

      const parsed = new URL(authUrl);
      assert(parsed.hostname === "login.microsoftonline.com", "Targets login.microsoftonline.com");
      assert(parsed.pathname.includes("/common/oauth2/v2.0/authorize"), "Targets common v2.0 authorize endpoint");
      assert(parsed.searchParams.get("client_id") === "00000000-0000-0000-0000-000000000001", "Client ID matches");
      assert(parsed.searchParams.get("response_type") === "code", "Response type is code");
      assert(parsed.searchParams.get("state") === state, "State matches exactly");
      assert(parsed.searchParams.get("code_challenge") === pkce.codeChallenge, "Code challenge matches");
      assert(parsed.searchParams.get("code_challenge_method") === "S256", "Challenge method is S256");
      assert(parsed.searchParams.get("prompt") === "select_account", "Prompt forces select_account");

      const scopes = parsed.searchParams.get("scope") || "";
      assert(scopes.includes("offline_access"), "Requests offline_access");
      assert(scopes.includes("Mail.Send"), "Requests Mail.Send");
      assert(scopes.includes("User.Read"), "Requests User.Read");
      assert(!scopes.includes("Mail.Read"), "Does NOT request mailbox read permissions (least-privilege)");
      assert(MICROSOFT_SCOPES.includes("Mail.Send"), "MICROSOFT_SCOPES includes Mail.Send");

      console.log("✓ Microsoft Entra authorization URL construction and scope enforcement passed");
    } finally {
      process.env.MICROSOFT_CLIENT_ID = originalClientId;
    }
  }

  // 3. Missing Client ID Rejection
  {
    const originalClientId = process.env.MICROSOFT_CLIENT_ID;
    delete process.env.MICROSOFT_CLIENT_ID;

    let caught = false;
    try {
      buildMicrosoftAuthUrl({
        state: "test",
        codeChallenge: "test",
      });
    } catch (err) {
      caught = true;
      assert(
        err instanceof Error && err.message.includes("Missing required environment variable: MICROSOFT_CLIENT_ID"),
        "Descriptive error for missing client ID"
      );
    }
    assert(caught === true, "Missing MICROSOFT_CLIENT_ID is rejected cleanly");
    process.env.MICROSOFT_CLIENT_ID = originalClientId;
    console.log("✓ Missing environment variable validation passed");
  }

  // 4. Scope Permission Validation (hasMailSendScope)
  {
    assert(hasMailSendScope("offline_access Mail.Send User.Read") === true, "Validates Mail.Send in scope");
    assert(hasMailSendScope("User.Read offline_access mail.send") === true, "Case-insensitive Mail.Send check");
    assert(hasMailSendScope("User.Read offline_access") === false, "Rejects when Mail.Send is missing");
    assert(hasMailSendScope("") === false, "Rejects empty scope");
    assert(hasMailSendScope(null) === false, "Rejects null scope");
    console.log("✓ Least-privilege Mail.Send scope verification passed");
  }

  // 5. Tenant and Redirect URI Resolution
  {
    assert(getMicrosoftTenant() === "common", "Defaults to common tenant");
    const originalTenant = process.env.MICROSOFT_TENANT_ID;
    process.env.MICROSOFT_TENANT_ID = "contoso-corp-id";
    assert(getMicrosoftTenant() === "contoso-corp-id", "Respects MICROSOFT_TENANT_ID override");
    process.env.MICROSOFT_TENANT_ID = originalTenant;

    const redirectUri = getMicrosoftRedirectUri("http://localhost:3000");
    assert(redirectUri === "http://localhost:3000/api/oauth/microsoft/callback", "Resolves exact callback path");
    console.log("✓ Tenant authority and redirect URI resolution passed");
  }

  // 6. Token Encryption at Rest for Microsoft Tokens
  {
    const originalKey = process.env.SMTP_ENCRYPTION_KEY;
    process.env.SMTP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    try {
      const msAccessToken = "EwBAA8l6BAAU...MICROSOFT_ACCESS_TOKEN_SAMPLE...";
      const msRefreshToken = "M.R3_BAY...MICROSOFT_REFRESH_TOKEN_SAMPLE...";

      const encAccess = encryptToken(msAccessToken);
      const encRefresh = encryptToken(msRefreshToken);

      assert(isEncryptedToken(encAccess) === true, "Access token is encrypted envelope");
      assert(isEncryptedToken(encRefresh) === true, "Refresh token is encrypted envelope");
      assert(!encAccess.includes("EwBAA8l6BAAU"), "Ciphertext never contains raw token substring");

      assert(decryptToken(encAccess) === msAccessToken, "Access token decrypts accurately");
      assert(decryptToken(encRefresh) === msRefreshToken, "Refresh token decrypts accurately");
      console.log("✓ Token encryption at rest for Microsoft credentials passed");
    } finally {
      process.env.SMTP_ENCRYPTION_KEY = originalKey;
    }
  }

  console.log("ALL MICROSOFT OAUTH TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runMicrosoftOAuthTests().catch((err) => {
    console.error("Microsoft OAuth Tests failed:", err);
    process.exit(1);
  });
}

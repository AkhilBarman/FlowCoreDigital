import assert from "assert";
import fs from "fs";
import path from "path";
import { inboundLeadSchema, publicIntakeSchema } from "../validations";
import { normalizeInboundLeadFields } from "../inbound-lead";
import { validateWebhookUrl } from "../smtp-ssrf-guard";
import { encryptToken, decryptToken, isEncryptedToken } from "../email-crypto";

export async function runSdkAndSecurityTests() {
  console.log("Running SDK & Security Hardening Tests...");

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. SDK Source Code Static & Feature Verification
  // ─────────────────────────────────────────────────────────────────────────────
  const sdkPath = path.resolve(process.cwd(), "public/sdk.js");
  assert.ok(fs.existsSync(sdkPath), "public/sdk.js must exist");
  const sdkContent = fs.readFileSync(sdkPath, "utf-8");

  // Check version
  assert.ok(
    sdkContent.includes('version: "1.2.0"'),
    "SDK should be version 1.2.0 with security hardening"
  );

  // Check DOM XSS escaping functions exist
  assert.ok(
    sdkContent.includes("function _escapeHtml"),
    "SDK must implement _escapeHtml helper for DOM XSS prevention"
  );
  assert.ok(
    sdkContent.includes("function _sanitizeId"),
    "SDK must implement _sanitizeId helper"
  );
  assert.ok(
    sdkContent.includes("function _sanitizeUrl"),
    "SDK must implement _sanitizeUrl helper to prevent javascript: URLs"
  );
  assert.ok(
    sdkContent.includes("function _sanitizeColor"),
    "SDK must implement _sanitizeColor helper to prevent CSS injection"
  );

  // Check Anti-Bot Honeypot input
  assert.ok(
    sdkContent.includes('name="_fc_hp_check"'),
    "SDK form template must include _fc_hp_check honeypot field"
  );
  assert.ok(
    sdkContent.includes('aria-hidden="true"'),
    "Honeypot field must have aria-hidden to not confuse screen readers"
  );

  // Check input length constraints
  assert.ok(
    sdkContent.includes('maxlength="120"'),
    "SDK form must enforce maxlength bounds on name and email inputs"
  );
  assert.ok(
    sdkContent.includes('maxlength="40"'),
    "SDK form must enforce maxlength bounds on phone inputs"
  );

  // Check double-submission lock
  assert.ok(
    sdkContent.includes("formElement._isSubmitting"),
    "SDK must implement concurrent submission lock (_isSubmitting)"
  );

  console.log("✓ SDK source code security features & honeypot verification passed");

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Inbound Lead Sanitization & Bot Payload Validation
  // ─────────────────────────────────────────────────────────────────────────────
  // Normalization must sanitize HTML tags in lead name, service, notes, and custom fields
  const rawLead = {
    organizationSlug: "test-gym",
    name: "<script>alert('xss')</script>John Doe",
    email: "john@example.com",
    service: "<img src=x onerror=alert(1)>Personal Training",
    notes: "<b>Notes with tags</b> and <script>stealCookies()</script>",
    customFields: {
      goal: "<marquee>Fast Weight Loss</marquee>",
      budget: 150,
    },
    honeypot: "",
    elapsedMs: 3500,
  };

  const parsed = publicIntakeSchema.safeParse(rawLead);
  assert.ok(parsed.success, "Valid lead payload with empty honeypot should parse successfully");

  const normalized = normalizeInboundLeadFields(parsed.data);
  assert.ok(
    !normalized.name.includes("<script>"),
    "Lead name must be sanitized of raw script tags"
  );
  assert.ok(
    normalized.name.includes("&lt;script&gt;"),
    "Lead name should be HTML-escaped"
  );
  assert.ok(
    !normalized.serviceInterested.includes("<img"),
    "serviceInterested must be sanitized of raw HTML tags"
  );
  assert.ok(
    !normalized.notes?.includes("<script>"),
    "notes must be sanitized of raw script tags"
  );
  assert.ok(
    typeof normalized.customFields.goal === "string" && !normalized.customFields.goal.includes("<marquee>"),
    "Custom fields must be sanitized of raw HTML tags"
  );

  console.log("✓ Lead payload sanitization against HTML injection passed");

  // Bot submission with honeypot triggered
  const botLead = {
    ...rawLead,
    honeypot: "automated_spam_value",
  };
  const botParsed = publicIntakeSchema.safeParse(botLead);
  assert.ok(botParsed.success, "Bot lead schema parses honeypot string");
  assert.equal(botParsed.data.honeypot, "automated_spam_value", "Honeypot value captured for filtering");

  console.log("✓ Bot honeypot schema validation passed");

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Webhook SSRF Destination Guard
  // ─────────────────────────────────────────────────────────────────────────────
  // Prohibited internal/cloud metadata destinations
  const prohibitedUrls = [
    "http://169.254.169.254/latest/meta-data/",
    "http://127.0.0.1:8080/admin",
    "http://localhost:3000/internal",
    "http://10.0.0.1/secrets",
    "http://192.168.1.1/router",
    "ftp://example.com/malicious",
  ];

  for (const url of prohibitedUrls) {
    const check = await validateWebhookUrl(url);
    assert.strictEqual(
      check.allowed,
      false,
      `validateWebhookUrl must block prohibited URL: ${url}`
    );
  }

  // Safe external public URLs
  const safeUrls = [
    "https://api.zapier.com/v1/lead",
    "https://hook.us1.make.com/webhooks/intake",
    "https://example.com/webhook",
  ];

  for (const url of safeUrls) {
    const check = await validateWebhookUrl(url);
    assert.strictEqual(
      check.allowed,
      true,
      `validateWebhookUrl should allow valid public destination: ${url}`
    );
  }

  console.log("✓ Webhook SSRF destination guard tests passed");

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Zero Plaintext Secrets / OAuth Token Encryption (Law 2)
  // ─────────────────────────────────────────────────────────────────────────────
  process.env.SMTP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  const rawGoogleAccessToken = "ya29.a0AfH6SMD_mock_google_oauth_access_token_12345";
  const rawGoogleRefreshToken = "1//04_mock_google_refresh_token_67890";

  const encAccess = encryptToken(rawGoogleAccessToken);
  const encRefresh = encryptToken(rawGoogleRefreshToken);

  assert.ok(isEncryptedToken(encAccess), "Encrypted access token must have enc:v1: prefix");
  assert.ok(isEncryptedToken(encRefresh), "Encrypted refresh token must have enc:v1: prefix");
  assert.notEqual(encAccess, rawGoogleAccessToken, "Stored access token must never be in plaintext");
  assert.notEqual(encRefresh, rawGoogleRefreshToken, "Stored refresh token must never be in plaintext");

  assert.strictEqual(
    decryptToken(encAccess),
    rawGoogleAccessToken,
    "Decrypted access token must match original plaintext"
  );
  assert.strictEqual(
    decryptToken(encRefresh),
    rawGoogleRefreshToken,
    "Decrypted refresh token must match original plaintext"
  );

  console.log("✓ Google OAuth token AES-256-GCM encryption tests passed");

  console.log("ALL SDK & APPLICATION SECURITY TESTS PASSED SUCCESSFULLY! 🛡️\n");
}

if (require.main === module) {
  runSdkAndSecurityTests().catch((err) => {
    console.error("Test failure:", err);
    process.exit(1);
  });
}

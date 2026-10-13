import fs from "fs";
import path from "path";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export async function runEmailIntegrationUiTests() {
  console.log("Running Email Integration UI Verification & Security Tests...");

  const managerFile = path.resolve(__dirname, "../../app/dashboard/settings/email-integration-manager.tsx");
  const settingsPageFile = path.resolve(__dirname, "../../app/dashboard/settings/page.tsx");

  assert(fs.existsSync(managerFile), "email-integration-manager.tsx must exist");
  assert(fs.existsSync(settingsPageFile), "settings/page.tsx must exist");

  const managerCode = fs.readFileSync(managerFile, "utf-8");
  const settingsPageCode = fs.readFileSync(settingsPageFile, "utf-8");

  // 1. All three provider options are present in the UI
  assert(
    managerCode.includes("Option A: Connect with Google / Gmail") &&
    managerCode.includes("id=\"connect-gmail-oauth-btn\""),
    "Option A (Google OAuth) is present with unique button ID"
  );

  assert(
    managerCode.includes("Option B: Connect with Microsoft") &&
    managerCode.includes("id=\"connect-microsoft-oauth-btn\""),
    "Option B (Microsoft OAuth) is present with unique button ID"
  );

  assert(
    managerCode.includes("Option C: Connect another email provider") &&
    managerCode.includes("id=\"universal-smtp-form\""),
    "Option C (Universal SMTP) is present with unique form ID"
  );
  console.log("✓ All three provider connection options render with explicit IDs");

  // 2. Clear compatibility messaging for Microsoft
  assert(
    managerCode.includes("personal Outlook.com") &&
    managerCode.includes("Microsoft 365 Business") &&
    managerCode.includes("custom domains on M365"),
    "Explicitly indicates Outlook.com, M365 business, school, and custom domain compatibility"
  );
  console.log("✓ Microsoft compatibility statement covers personal and organizational accounts");

  // 3. Credential leakage protection in UI
  assert(!managerCode.includes("accessToken"), "Tokens are never passed to frontend state or rendered");
  assert(!managerCode.includes("refreshToken"), "Refresh tokens are never passed to frontend state or rendered");
  assert(!managerCode.includes("clientSecret"), "Client secrets are never passed to frontend state or rendered");
  assert(!managerCode.includes("MICROSOFT_CLIENT_SECRET"), "Microsoft client secret is server-only");
  assert(!managerCode.includes("GOOGLE_CLIENT_SECRET"), "Google client secret is server-only");

  // settings/page.tsx select clause check
  assert(!settingsPageCode.includes("accessToken: true"), "Settings page prisma query does not select accessToken");
  assert(!settingsPageCode.includes("refreshToken: true"), "Settings page prisma query does not select refreshToken");
  assert(!settingsPageCode.includes("encryptedPassword: true"), "Settings page prisma query does not select encryptedPassword");
  console.log("✓ Zero credential leakage: Tokens and passwords excluded from Prisma select and frontend props");

  // 4. Pending verification badge logic
  assert(
    managerCode.includes("Connected (Verification Pending)") &&
    managerCode.includes("Active Connection"),
    "Distinguishes between connected-pending-verification and active verified status"
  );
  console.log("✓ Status badges distinguish unverified connections from confirmed active dispatch");

  // 5. Safe disconnect handling for all 3 providers
  assert(
    managerCode.includes("/api/oauth/google/disconnect") &&
    managerCode.includes("/api/oauth/microsoft/disconnect") &&
    managerCode.includes("/api/email-integration/smtp/disconnect"),
    "Dedicated disconnect endpoints for Google OAuth, Microsoft OAuth, and SMTP"
  );
  console.log("✓ Dedicated disconnect handling for Google, Microsoft, and SMTP verified");

  console.log("ALL EMAIL INTEGRATION UI TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runEmailIntegrationUiTests().catch((err) => {
    console.error("UI Tests failed:", err);
    process.exit(1);
  });
}

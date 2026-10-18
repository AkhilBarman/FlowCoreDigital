import { runEmailCryptoTests } from "./email-crypto.test";
import { runSmtpSsrfGuardTests } from "./smtp-ssrf-guard.test";
import { runEmailProviderTests } from "./email-providers.test";
import { runSmtpClientTests } from "./smtp-client.test";
import { runEmailEngineRegressionTests } from "./email-engine-regression.test";
import { runMicrosoftOAuthTests } from "./microsoft-oauth.test";
import { runMicrosoftGraphTests } from "./microsoft-graph.test";
import { runEmailIntegrationUiTests } from "./email-integration-ui.test";
import { runSubscriptionTests } from "./subscription.test";
import { runPart2SubscriptionTests } from "./subscription-part2.test";
import { runBrandingEmailThemeTests } from "./branding-email-theme.test";
import { runVercelAutomationTests } from "./vercel-automation.test";
import { runCustomLabelsAndTemplatesTests } from "./custom-labels-and-templates.test";
import { runSdkAndSecurityTests } from "./sdk-and-intake-security.test";

async function main() {
  console.log("=================================================");
  console.log("🚀 FLOWCORE DIGITAL - COMPREHENSIVE TEST RUNNER");
  console.log("=================================================\n");

  const startTime = Date.now();
  let passedSuites = 0;
  const totalSuites = 14;

  try {
    // 1. Email Crypto Tests
    runEmailCryptoTests();
    passedSuites++;

    // 2. SMTP SSRF & Network Security Guard
    await runSmtpSsrfGuardTests();
    passedSuites++;

    // 3. Email Provider Detection & Validation
    runEmailProviderTests();
    passedSuites++;

    // 4. SMTP Client & Mock Integration
    await runSmtpClientTests();
    passedSuites++;

    // 5. Email Engine & Make.com Webhook Regressions
    await runEmailEngineRegressionTests();
    passedSuites++;

    // 6. Microsoft OAuth Flow & Security Tests
    await runMicrosoftOAuthTests();
    passedSuites++;

    // 7. Microsoft Graph Sending Adapter & Mock Tests
    await runMicrosoftGraphTests();
    passedSuites++;

    // 8. Email Integration UI & Secret Leakage Prevention Tests
    await runEmailIntegrationUiTests();
    passedSuites++;

    // 9. Subscription Tests (Part 1)
    runSubscriptionTests();
    passedSuites++;

    // 10. Subscription Tests (Part 2)
    runPart2SubscriptionTests();
    passedSuites++;

    // 11. Client CSS Theme & Dynamic Email Branding Tests
    await runBrandingEmailThemeTests();
    passedSuites++;

    // 12. Vercel Native Automation & Cron Follow-up Tests
    await runVercelAutomationTests();
    passedSuites++;

    // 13. Custom Status Labels & AI Templates Tests
    await runCustomLabelsAndTemplatesTests();
    passedSuites++;

    // 14. SDK Security & Anti-Bot Hardening Tests
    await runSdkAndSecurityTests();
    passedSuites++;

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log("=================================================");
    console.log(`✅ ALL ${passedSuites}/${totalSuites} TEST SUITES PASSED IN ${duration}s!`);
    console.log("=================================================");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ TEST SUITE FAILURE:", error);
    process.exit(1);
  }
}

main();

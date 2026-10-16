import assert from "node:assert/strict";
import { publicIntakeSchema } from "../validations";
import {
  getTemplateContextForLead,
  generateWelcomeEmail,
  generateDay1Followup,
  generateDay3Followup,
} from "../../config/emailTemplates";
import type { Lead, Organization } from "@prisma/client";

export async function runBrandingEmailThemeTests() {
  console.log("Running Client CSS Theme & Dynamic Email Branding Tests...");

  // 1. Validation test: publicIntakeSchema accepts extracted branding
  const intakePayload = {
    organizationSlug: "apex-fitness-f6f440",
    name: "Alex Cross",
    email: "alex@example.com",
    phone: "+1 (555) 987-6543",
    service: "Personal Training",
    source: "Website Enquiry Form",
    branding: {
      primaryColor: "#0284c7",
      fontFamily: "Plus Jakarta Sans",
      backgroundColor: "#ffffff",
      textColor: "#0f172a",
    },
  };

  const parsed = publicIntakeSchema.safeParse(intakePayload);
  assert.ok(parsed.success, "publicIntakeSchema must accept extracted branding payload");
  assert.equal(parsed.data.branding?.primaryColor, "#0284c7");
  assert.equal(parsed.data.branding?.fontFamily, "Plus Jakarta Sans");
  console.log("✓ Public intake schema validation with extracted branding passed");

  // 2. Mock Organization with saved branding in onboardingNotes
  const mockOrg: Organization = {
    id: "org-apex-123",
    name: "Apex Fitness Club",
    slug: "apex-fitness-f6f440",
    webhookSecret: "secret-123",
    ownerEmail: "owner@apexfitness.com",
    allowedEmails: ["owner@apexfitness.com"],
    s1AutomationWebhookUrl: null,
    businessType: "Gym",
    subscriptionPlan: "GROWTH",
    subscriptionStatus: "ACTIVE",
    subscriptionStartedAt: new Date(),
    subscriptionExpiresAt: new Date(Date.now() + 30 * 86400000),
    paymentDueAt: null,
    pastDueSince: null,
    suspendedAt: null,
    customStatusLabels: null,
    formConfig: null,
    onboardingNotes: JSON.stringify({
      branding: {
        primaryColor: "#0284c7",
        fontFamily: "Plus Jakarta Sans",
      },
    }),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockLead: Lead & { organization: Organization } = {
    id: "lead-456",
    organizationId: mockOrg.id,
    name: "Alex Cross",
    email: "alex@example.com",
    phone: "+15559876543",
    serviceInterested: "Personal Training",
    source: "Website Enquiry Form",
    status: "NEW_LEAD",
    notes: null,
    customFields: {},
    joined: false,
    lastFollowUpAt: null,
    followUpStage: 0,
    followUpCount: 0,
    automationActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    organization: mockOrg,
  };

  // 3. Template Context resolution test
  const context = getTemplateContextForLead(mockLead);
  assert.equal(context.organizationBranding?.primaryColor, "#0284c7");
  assert.equal(context.organizationBranding?.fontFamily, "Plus Jakarta Sans");
  console.log("✓ getTemplateContextForLead correctly parsed custom branding from onboardingNotes");

  // 4. Welcome Email rendering test
  const welcomeEmail = generateWelcomeEmail(context);
  assert.ok(
    welcomeEmail.html.includes("background-color: #0284c7"),
    "Welcome email HTML must contain the extracted website primary color (#0284c7)"
  );
  assert.ok(
    welcomeEmail.html.includes("font-family: Plus Jakarta Sans"),
    "Welcome email HTML must contain the extracted website font-family"
  );
  assert.ok(
    welcomeEmail.html.includes("Alex Cross"),
    "Welcome email HTML must contain sanitized lead name"
  );
  console.log("✓ generateWelcomeEmail successfully rendered client website color and font");

  // 5. Day 1 and Day 3 follow-ups rendering test
  const day1Email = generateDay1Followup(context);
  assert.ok(
    day1Email.html.includes("background-color: #0284c7"),
    "Day 1 email HTML must contain the extracted website primary color"
  );

  const day3Email = generateDay3Followup(context);
  assert.ok(
    day3Email.html.includes("background-color: #0284c7"),
    "Day 3 email HTML must contain the extracted website primary color"
  );
  console.log("✓ Follow-up sequence emails consistently inherit extracted website theme");

  // 6. Fallback test when no branding is present
  const unbrandedOrg: Organization = {
    ...mockOrg,
    onboardingNotes: null,
  };
  const unbrandedLead: Lead & { organization: Organization } = {
    ...mockLead,
    organization: unbrandedOrg,
  };
  const unbrandedContext = getTemplateContextForLead(unbrandedLead);
  assert.equal(
    unbrandedContext.organizationBranding?.primaryColor,
    "#ef4444", // Default Gym color
    "Unbranded Gym org should fall back to default #ef4444"
  );
  console.log("✓ Fallback to industry default color verified when no branding is received");

  console.log("ALL BRANDING & EMAIL THEME TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (process.argv[1]?.endsWith("branding-email-theme.test.ts")) {
  runBrandingEmailThemeTests().catch((err) => {
    console.error("Test failed:", err);
    process.exit(1);
  });
}

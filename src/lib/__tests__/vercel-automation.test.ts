import assert from "node:assert/strict";
import { dispatchDirectWelcomeEmail, triggerS1Automation } from "../s1-automation";
import { processDueFollowUps } from "../followup-processor";
import type { Lead, Organization } from "@prisma/client";

export async function runVercelAutomationTests() {
  console.log("Running Vercel Native Automation & Cron Follow-up Tests...");

  const mockOrg: Organization = {
    id: "mock-org-vercel-1",
    name: "Iron & Pulse Gym",
    slug: "iron-pulse-gym",
    webhookSecret: "secret-iron-pulse",
    ownerEmail: "owner@ironpulse.com",
    allowedEmails: ["owner@ironpulse.com"],
    s1AutomationWebhookUrl: null,
    onboardingNotes: JSON.stringify({
      branding: { primaryColor: "#3b82f6" },
    }),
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
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockLead: Lead = {
    id: "mock-lead-vercel-1",
    organizationId: mockOrg.id,
    name: "Diana Prince",
    email: "diana@example.com",
    phone: "+15551234567",
    serviceInterested: "Strength Training",
    source: "Website Enquiry Form",
    status: "NEW_LEAD",
    notes: null,
    customFields: {},
    joined: false,
    followUpStage: 0,
    lastFollowUpAt: null,
    followUpCount: 0,
    automationActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // 1. Direct Welcome Email - No integration graceful skip
  const noIntResult = await dispatchDirectWelcomeEmail(mockOrg, mockLead);
  assert.equal(noIntResult.sent, false);
  assert.ok(
    noIntResult.reason?.includes("No email integration"),
    "Must report absence of integration gracefully without throwing"
  );
  console.log("✓ dispatchDirectWelcomeEmail handles missing integration gracefully");

  // 2. Direct Welcome Email - Lead without email check
  const noEmailLead: Lead = { ...mockLead, email: null };
  const noEmailResult = await dispatchDirectWelcomeEmail(mockOrg, noEmailLead);
  assert.equal(noEmailResult.sent, false);
  console.log("✓ dispatchDirectWelcomeEmail handles leads without email safely");

  // 3. triggerS1Automation never throws even if webhook is null or fails
  await assert.doesNotReject(async () => {
    await triggerS1Automation(mockOrg, mockLead);
  }, "triggerS1Automation must be fire-and-forget and never throw");
  console.log("✓ triggerS1Automation executes natively on Vercel without throwing");

  // 4. Follow-up processor function contract validation
  assert.equal(typeof processDueFollowUps, "function");
  console.log("✓ processDueFollowUps function contract verified");

  console.log("ALL VERCEL AUTOMATION & CRON TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (process.argv[1]?.endsWith("vercel-automation.test.ts")) {
  runVercelAutomationTests().catch((err) => {
    console.error("Test failed:", err);
    process.exit(1);
  });
}

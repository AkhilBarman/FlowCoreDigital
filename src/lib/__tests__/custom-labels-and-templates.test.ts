import assert from "node:assert";
import { LeadStatus } from "@prisma/client";
import {
  parseCustomStatusLabels,
  getOrganizationStatusLabel,
  resolveAllStatusLabels,
} from "../custom-labels";
import {
  interpolateVariables,
  buildAIPrompt,
  parseAIGeneratedTemplates,
  renderCustomTemplate,
} from "../template-service";

export async function runCustomLabelsAndTemplatesTests() {
  console.log("\nRunning Custom Status Labels & AI Templates Tests...");

  // 1. parseCustomStatusLabels
  {
    const emptyResult = parseCustomStatusLabels(null);
    assert.deepStrictEqual(emptyResult, {});

    const jsonString = JSON.stringify({
      NEW_LEAD: "New Patient",
      CONTACTED: "Consultation Booked",
      JOINED: "Treatment Active",
      NOT_INTERESTED: "Dropped",
    });
    const parsed = parseCustomStatusLabels(jsonString);
    assert.strictEqual(parsed.NEW_LEAD, "New Patient");
    assert.strictEqual(parsed.JOINED, "Treatment Active");
    console.log("✓ parseCustomStatusLabels handles JSON string and objects cleanly");
  }

  // 2. getOrganizationStatusLabel & fallback
  {
    const customJson = { JOINED: "Client Won", NOT_INTERESTED: "Lost" };
    // Custom label should be returned for JOINED
    assert.strictEqual(
      getOrganizationStatusLabel(LeadStatus.JOINED, customJson),
      "Client Won"
    );
    // Unset status should fall back to default ("New Lead")
    assert.strictEqual(
      getOrganizationStatusLabel(LeadStatus.NEW_LEAD, customJson),
      "New Lead"
    );

    const allLabels = resolveAllStatusLabels(customJson);
    assert.strictEqual(allLabels.JOINED, "Client Won");
    assert.strictEqual(allLabels.NEW_LEAD, "New Lead");
    assert.strictEqual(allLabels.CONTACTED, "Contacted");
    console.log("✓ getOrganizationStatusLabel & resolveAllStatusLabels fallback gracefully");
  }

  // 3. interpolateVariables
  {
    const template = "Hi {{lead_name}}, thank you for asking about {{service}} at {{business_name}}!";
    const vars = {
      leadName: "Sarah Connor",
      organizationName: "Cyberdyne Systems",
      serviceInterested: "Security Consulting",
    };
    const interpolated = interpolateVariables(template, vars);
    assert.strictEqual(
      interpolated,
      "Hi Sarah Connor, thank you for asking about Security Consulting at Cyberdyne Systems!"
    );

    // Test alternate casing placeholders
    const template2 = "Welcome {{name}} to {{org_name}} for {{serviceInterested}}";
    const interpolated2 = interpolateVariables(template2, vars);
    assert.strictEqual(
      interpolated2,
      "Welcome Sarah Connor to Cyberdyne Systems for Security Consulting"
    );
    console.log("✓ interpolateVariables replaces all variable syntax variations");
  }

  // 4. buildAIPrompt
  {
    const prompt = buildAIPrompt("Apex Dental Clinic", {
      businessType: "General",
      statusLabels: { JOINED: "Treatment Started" },
    });
    assert.ok(prompt.includes("Apex Dental Clinic"));
    assert.ok(prompt.includes("---START_WELCOME---"));
    assert.ok(prompt.includes("---START_DAY1---"));
    assert.ok(prompt.includes("---START_DAY3---"));
    console.log("✓ buildAIPrompt generates structured prompt with delimiters and custom tags");
  }

  // 5. parseAIGeneratedTemplates
  {
    const sampleAIOutput = `
Here are the high-converting email templates for your clinic:

---START_WELCOME---
SUBJECT: Welcome to Apex Dental - Your Smile Journey Begins
BODY:
Hi {{lead_name}}, thank you for reaching out to {{business_name}} regarding {{service}}. We are excited to assist you!
---END_WELCOME---

---START_DAY1---
SUBJECT: Quick question about your {{service}} consultation
BODY:
Hello {{lead_name}}, checking in from {{business_name}}! Do you have any questions before we book your session?
---END_DAY1---

---START_DAY3---
SUBJECT: We saved a spot for you at {{business_name}}
BODY:
Hi {{lead_name}}, just wanted to follow up one last time regarding {{service}} at {{business_name}}.
---END_DAY3---
    `;

    const parsed = parseAIGeneratedTemplates(sampleAIOutput);
    assert.ok(parsed.welcome);
    assert.strictEqual(
      parsed.welcome?.subject,
      "Welcome to Apex Dental - Your Smile Journey Begins"
    );
    assert.ok(parsed.welcome?.body.includes("{{lead_name}}"));

    assert.ok(parsed.day1);
    assert.strictEqual(
      parsed.day1?.subject,
      "Quick question about your {{service}} consultation"
    );

    assert.ok(parsed.day3);
    assert.strictEqual(
      parsed.day3?.subject,
      "We saved a spot for you at {{business_name}}"
    );

    console.log("✓ parseAIGeneratedTemplates successfully parses all 3 templates from AI output");
  }

  // 5b. parseAIGeneratedTemplates - single email pasted without delimiters
  {
    const singlePastedText = `SUBJECT: Welcome to {{business_name}} - Your Fitness Journey Starts Here
BODY:
Hi {{lead_name}},

Thank you for your interest in {{business_name}}! We're excited to help you take the next step toward your fitness goals.

Whether you're looking to build muscle, lose weight, improve your fitness, or work with a personal trainer, our team is here to help you find the right approach for your needs.

Best regards,
The Team at {{business_name}}`;

    const parsed = parseAIGeneratedTemplates(singlePastedText, "WELCOME");
    assert.ok(parsed.welcome, "Should successfully parse single email without delimiters");
    assert.strictEqual(
      parsed.welcome?.subject,
      "Welcome to {{business_name}} - Your Fitness Journey Starts Here"
    );
    assert.ok(parsed.welcome?.body.includes("Thank you for your interest"));
    console.log("✓ parseAIGeneratedTemplates successfully parses single email without delimiters");
  }

  // 6. renderCustomTemplate
  {
    const output = renderCustomTemplate(
      {
        subject: "Welcome to {{business_name}}, {{lead_name}}!",
        body: "We received your inquiry regarding {{service}}.",
      },
      {
        leadName: "John Doe",
        organizationName: "Nova Fitness",
        serviceInterested: "VIP Coaching",
      }
    );
    assert.strictEqual(output.subject, "Welcome to Nova Fitness, John Doe!");
    assert.ok(output.html.includes("Nova Fitness"));
    assert.ok(output.html.includes("VIP Coaching"));
    assert.ok(output.text.includes("Nova Fitness"));
    console.log("✓ renderCustomTemplate generates wrapped HTML and text layouts");
  }

  console.log("ALL CUSTOM LABELS & TEMPLATES TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (process.argv[1]?.endsWith("custom-labels-and-templates.test.ts")) {
  runCustomLabelsAndTemplatesTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

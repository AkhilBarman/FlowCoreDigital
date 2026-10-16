import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LeadStatus } from "@prisma/client";
import { validateSenderAuth, dispatchOrganizationEmail } from "@/lib/email-engine";
import { getTemplateContextForLead, generateDay1Followup, generateDay3Followup } from "@/config/emailTemplates";
import { renderCustomTemplate } from "@/lib/template-service";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`followup-email:${clientIp}`, 15, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

    // 1. Authenticate caller
    const authResult = await validateSenderAuth(req);
    if (!authResult.ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Parse body parameters
    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { leadId } = body;
    if (!leadId || typeof leadId !== "string") {
      return NextResponse.json({ error: "Missing or invalid leadId" }, { status: 400 });
    }

    // 3. Retrieve lead with organization details
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { organization: true },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // 4. Validate organization ownership
    if (authResult.type === "org" && lead.organizationId !== authResult.orgId) {
      return NextResponse.json(
        { error: "Forbidden: Lead does not belong to authorized organization" },
        { status: 403 }
      );
    }

    // 5. Ensure lead is active and automation is enabled (Safety Check)
    if (!lead.automationActive) {
      return NextResponse.json({ error: "Lead has automation disabled" }, { status: 400 });
    }

    if (lead.status !== LeadStatus.NEW_LEAD && lead.status !== LeadStatus.CONTACTED) {
      return NextResponse.json(
        { error: `Cannot send follow-up: lead status is currently ${lead.status}` },
        { status: 400 }
      );
    }

    if (!lead.email) {
      return NextResponse.json({ error: "Lead has no email address configured" }, { status: 400 });
    }

    // 6. Find Email Integration and custom follow-up templates for organization
    const [integration, customTemplate] = await Promise.all([
      prisma.emailIntegration.findUnique({
        where: { organizationId: lead.organizationId },
      }),
      prisma.emailTemplate.findUnique({
        where: {
          organizationId_type: {
            organizationId: lead.organizationId,
            type: lead.followUpStage === 0 ? "FOLLOWUP_DAY_1" : "FOLLOWUP_DAY_3",
          },
        },
      }),
    ]);

    if (!integration) {
      return NextResponse.json(
        { error: "Email integration not configured for this organization" },
        { status: 400 }
      );
    }

    // 7. Select Follow-up template based on current followUpStage
    const context = getTemplateContextForLead(lead);
    let subject = "";
    let bodyHtml = "";
    let bodyText = "";
    const orgName = lead.organization.name;

    if (lead.followUpStage === 0) {
      const template = customTemplate
        ? renderCustomTemplate(customTemplate, context)
        : generateDay1Followup(context);
      subject = template.subject;
      bodyHtml = template.html;
      bodyText = template.text;
    } else if (lead.followUpStage === 1) {
      const template = customTemplate
        ? renderCustomTemplate(customTemplate, context)
        : generateDay3Followup(context);
      subject = template.subject;
      bodyHtml = template.html;
      bodyText = template.text;
    } else {
      return NextResponse.json(
        { error: `Follow-up stage is ${lead.followUpStage}. Automation sequence is already complete.` },
        { status: 400 }
      );
    }

    // 8. Deliver via provider-aware email engine (Gmail or SMTP)
    const { messageId } = await dispatchOrganizationEmail({
      organizationId: lead.organizationId,
      orgName,
      toName: lead.name,
      toEmail: lead.email,
      subject,
      bodyHtml,
      bodyText,
    });

    // 9. Log the event
    console.info(
      `[email:followup:sent] orgId=${lead.organizationId} leadId=${lead.id} stage=${lead.followUpStage} email=${lead.email} messageId=${messageId}`
    );

    return NextResponse.json({
      success: true,
      stage: lead.followUpStage,
      messageId,
    });
  } catch (error) {
    console.error("[api:send-followup-email] Unexpected error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

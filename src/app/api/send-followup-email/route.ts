import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LeadStatus } from "@prisma/client";
import { validateSenderAuth, sendMailThroughGmail } from "@/lib/email-engine";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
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

    // 6. Find Gmail Integration for organization
    const integration = await prisma.emailIntegration.findUnique({
      where: { organizationId: lead.organizationId },
    });

    if (!integration) {
      return NextResponse.json(
        { error: "Gmail integration not configured for this organization" },
        { status: 400 }
      );
    }

    // 7. Select Follow-up template based on current followUpStage
    let subject = "";
    let bodyHtml = "";
    const orgName = lead.organization.name;

    if (lead.followUpStage === 0) {
      // Day 1 Follow-up Template
      subject = `Following up regarding your enquiry with ${orgName}`;
      bodyHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6; color: #333333; background-color: #ffffff;">
          <p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">Hi ${lead.name},</p>
          <p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">I wanted to quickly check in regarding your enquiry about <strong>${lead.serviceInterested}</strong> at ${orgName}.</p>
          <p style="margin-top: 0; margin-bottom: 24px; font-size: 15px;">Do you have any questions, or would you like to schedule a quick call to go over details? Let me know what works best for you.</p>
          <hr style="border: none; border-top: 1px solid #eaeaea; margin: 24px 0;" />
          <p style="font-size: 12px; color: #888888; margin-top: 0; margin-bottom: 20px; line-height: 1.5;">If you are no longer interested in receiving follow-up updates, you can reply directly to let us know.</p>
          <p style="font-size: 15px; font-weight: 600; margin-top: 0; margin-bottom: 0;">Best regards,<br/>The ${orgName} Team</p>
        </div>
      `;
    } else if (lead.followUpStage === 1) {
      // Day 3 Follow-up Template
      subject = `Checking back in: ${lead.serviceInterested}`;
      bodyHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6; color: #333333; background-color: #ffffff;">
          <p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">Hi ${lead.name},</p>
          <p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">Just following up on my previous message. I know you're busy, but I wanted to make sure we answered any questions you might have about our <strong>${lead.serviceInterested}</strong> service.</p>
          <p style="margin-top: 0; margin-bottom: 24px; font-size: 15px;">Please feel free to reply directly here if you are still looking to proceed or if you need any additional information.</p>
          <hr style="border: none; border-top: 1px solid #eaeaea; margin: 24px 0;" />
          <p style="font-size: 12px; color: #888888; margin-top: 0; margin-bottom: 20px; line-height: 1.5;">If you are no longer interested, no action is needed and this will be our final check-in.</p>
          <p style="font-size: 15px; font-weight: 600; margin-top: 0; margin-bottom: 0;">Best regards,<br/>The ${orgName} Team</p>
        </div>
      `;
    } else {
      return NextResponse.json(
        { error: `Follow-up stage is ${lead.followUpStage}. Automation sequence is already complete.` },
        { status: 400 }
      );
    }

    // 8. Deliver via Gmail API
    const messageId = await sendMailThroughGmail(
      integration,
      orgName,
      integration.email,
      lead.name,
      lead.email,
      subject,
      bodyHtml
    );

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
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Internal Server Error", details: errorMessage }, { status: 500 });
  }
}

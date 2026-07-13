import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateSenderAuth, sendMailThroughGmail } from "@/lib/email-engine";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    // 1. Authenticate caller (supports global key & org secrets)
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

    // 3. Retrieve lead and include organization context
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { organization: true },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // 4. Validate organization ownership (Multi-Tenant security checks)
    if (authResult.type === "org" && lead.organizationId !== authResult.orgId) {
      return NextResponse.json(
        { error: "Forbidden: Lead does not belong to authorized organization" },
        { status: 403 }
      );
    }

    if (!lead.email) {
      return NextResponse.json({ error: "Lead has no email address configured" }, { status: 400 });
    }

    // 5. Find Gmail Integration for organization
    const integration = await prisma.emailIntegration.findUnique({
      where: { organizationId: lead.organizationId },
    });

    if (!integration) {
      return NextResponse.json(
        { error: "Gmail integration not configured for this organization" },
        { status: 400 }
      );
    }

    // 6. Build the welcome email template
    const orgName = lead.organization.name;
    const subject = `Welcome to ${orgName}!`;
    const bodyHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6; color: #333333; background-color: #ffffff;">
        <h2 style="color: #111111; font-size: 20px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Hello ${lead.name},</h2>
        <p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">Thank you for reaching out to <strong>${orgName}</strong>!</p>
        <p style="margin-top: 0; margin-bottom: 24px; font-size: 15px;">We have received your enquiry regarding <strong>${lead.serviceInterested}</strong>. Our team is reviewing your information and will be in touch with you shortly.</p>
        <hr style="border: none; border-top: 1px solid #eaeaea; margin: 24px 0;" />
        <p style="font-size: 12px; color: #888888; margin-top: 0; margin-bottom: 20px; line-height: 1.5;">This is an automated notification. If you did not request this info, you can safely ignore this message.</p>
        <p style="font-size: 15px; font-weight: 600; margin-top: 0; margin-bottom: 0;">Best regards,<br/>The ${orgName} Team</p>
      </div>
    `;

    // 7. Send the email using the Gmail REST API (handles refresh automatically)
    const messageId = await sendMailThroughGmail(
      integration,
      orgName,
      integration.email,
      lead.name,
      lead.email,
      subject,
      bodyHtml
    );

    // 8. Log the event
    console.info(
      `[email:welcome:sent] orgId=${lead.organizationId} leadId=${lead.id} email=${lead.email} messageId=${messageId}`
    );

    return NextResponse.json({
      success: true,
      messageId,
    });
  } catch (error) {
    console.error("[api:send-welcome-email] Unexpected error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Internal Server Error", details: errorMessage }, { status: 500 });
  }
}

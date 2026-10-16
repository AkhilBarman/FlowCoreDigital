import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateSenderAuth, dispatchOrganizationEmail } from "@/lib/email-engine";
import { getTemplateContextForLead, generateWelcomeEmail } from "@/config/emailTemplates";
import { renderCustomTemplate } from "@/lib/template-service";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`welcome-email:${clientIp}`, 15, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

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

    // 5. Find Email Integration and custom Welcome template for organization
    const [integration, customWelcome] = await Promise.all([
      prisma.emailIntegration.findUnique({
        where: { organizationId: lead.organizationId },
      }),
      prisma.emailTemplate.findUnique({
        where: {
          organizationId_type: {
            organizationId: lead.organizationId,
            type: "WELCOME",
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

    // 6. Build the welcome email template using centralized system or custom template
    const context = getTemplateContextForLead(lead);
    const { subject, html: bodyHtml, text: bodyText } = customWelcome
      ? renderCustomTemplate(customWelcome, context)
      : generateWelcomeEmail(context);
    const orgName = lead.organization.name;

    // 7. Send the email using provider-aware engine (supports Gmail & SMTP)
    const { messageId } = await dispatchOrganizationEmail({
      organizationId: lead.organizationId,
      orgName,
      toName: lead.name,
      toEmail: lead.email,
      subject,
      bodyHtml,
      bodyText,
    });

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
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";
import { dispatchOrganizationEmail } from "@/lib/email-engine";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`email-test-send:${clientIp}`, 5, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    const [org, integration] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, name: true },
      }),
      prisma.emailIntegration.findUnique({
        where: { organizationId },
      }),
    ]);

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    if (!integration) {
      return NextResponse.json({ error: "No active email integration found" }, { status: 400 });
    }

    const subject = `[Test Email] FlowCore verified dispatch for ${org.name}`;
    const timestamp = new Date().toUTCString();

    const bodyHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-top: 0;">Email Verification Test</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.5;">
          This is an on-demand verification email triggered from your FlowCore Settings dashboard.
        </p>
        <div style="background-color: #f3f4f6; padding: 12px 16px; border-radius: 6px; margin: 16px 0; font-size: 13px; color: #4b5563;">
          <div><strong>Provider:</strong> ${integration.provider}</div>
          <div><strong>Sender:</strong> ${integration.email}</div>
          <div><strong>Timestamp:</strong> ${timestamp}</div>
        </div>
        <p style="color: #6b7280; font-size: 13px; margin-bottom: 0;">
          Your email integration is operating normally.
        </p>
      </div>
    `;

    const bodyText = `Email Verification Test\n\nThis is an on-demand verification email triggered from your FlowCore Settings dashboard.\n\nProvider: ${integration.provider}\nSender: ${integration.email}\nTimestamp: ${timestamp}\n\nYour email integration is operating normally.`;

    const { messageId } = await dispatchOrganizationEmail({
      organizationId,
      orgName: org.name,
      toName: "Workspace Admin",
      toEmail: integration.email,
      subject,
      bodyHtml,
      bodyText,
    });

    // Update lastVerifiedAt
    await prisma.emailIntegration.update({
      where: { organizationId },
      data: { lastVerifiedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      messageId,
      message: `Test email successfully dispatched to ${integration.email}`,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "Unauthorized" || err.message === "No organization")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("[api:email-integration:test] Failed to send test email:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send test email" },
      { status: 500 }
    );
  }
}

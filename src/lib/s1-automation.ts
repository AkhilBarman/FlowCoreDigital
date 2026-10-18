import type { Lead, Organization } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dispatchOrganizationEmail } from "@/lib/email-engine";
import { getTemplateContextForLead, generateWelcomeEmail } from "@/config/emailTemplates";
import { renderCustomTemplate } from "@/lib/template-service";
import { validateWebhookUrl } from "@/lib/smtp-ssrf-guard";

async function postJson(url: string, body: unknown) {
  const ssrfCheck = await validateWebhookUrl(url);
  if (!ssrfCheck.allowed) {
    throw new Error(`SSRF guard blocked webhook destination: ${ssrfCheck.reason}`);
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`S1 webhook failed (${res.status}): ${text}`);
  }
}

export type S1LeadPayload = {
  leadId: string;
  organizationName: string;
  name: string;
  email: string | null;
  phone: string | null;
  service: string;
  source: string;
  createdAt: string;
};

/**
 * Dispatches a personalized, branded welcome email directly to the lead via the organization's
 * connected email integration (Gmail OAuth, Microsoft OAuth, or SMTP) directly on Vercel.
 */
export async function dispatchDirectWelcomeEmail(
  org: Organization,
  lead: Lead
): Promise<{ sent: boolean; messageId?: string; reason?: string }> {
  if (!lead.email) {
    return { sent: false, reason: "Lead has no email address configured" };
  }

  const [integration, customWelcome] = await Promise.all([
    prisma.emailIntegration.findUnique({
      where: { organizationId: org.id },
    }),
    prisma.emailTemplate.findUnique({
      where: {
        organizationId_type: {
          organizationId: org.id,
          type: "WELCOME",
        },
      },
    }),
  ]);

  if (!integration) {
    console.info(`[welcome:direct:skipped] No email integration configured for orgId=${org.id}`);
    return { sent: false, reason: "No email integration configured for organization" };
  }

  try {
    const context = getTemplateContextForLead({ ...lead, organization: org });
    const { subject, html: bodyHtml, text: bodyText } = customWelcome
      ? renderCustomTemplate(customWelcome, context)
      : generateWelcomeEmail(context);

    const { messageId } = await dispatchOrganizationEmail({
      organizationId: org.id,
      orgName: org.name,
      toName: lead.name,
      toEmail: lead.email,
      subject,
      bodyHtml,
      bodyText,
    });

    console.info(
      `[welcome:direct:sent] orgId=${org.id} leadId=${lead.id} email=${lead.email} messageId=${messageId}`
    );
    return { sent: true, messageId };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(`[welcome:direct:failed] orgId=${org.id} leadId=${lead.id} error:`, errMsg);
    return { sent: false, reason: errMsg };
  }
}

/**
 * Automated intake pipeline trigger executed immediately when a lead is captured on Vercel.
 * Sends the welcome email natively, then pings any legacy external webhook if configured.
 * Never throws.
 */
export async function triggerS1Automation(org: Organization, lead: Lead) {
  // 1. Direct Welcome Email Dispatch on Vercel (eliminates Make.com dependency)
  await dispatchDirectWelcomeEmail(org, lead);

  // 2. Optional legacy external webhook (if configured)
  if (!org.s1AutomationWebhookUrl) return;

  const payload: S1LeadPayload = {
    leadId: lead.id,
    organizationName: org.name,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    service: lead.serviceInterested,
    source: lead.source,
    createdAt: lead.createdAt.toISOString(),
  };

  try {
    await postJson(org.s1AutomationWebhookUrl, payload);
  } catch (err) {
    console.error("[s1] automation webhook failed", err);
  }
}

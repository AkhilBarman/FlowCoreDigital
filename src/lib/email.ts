import { Resend } from "resend";
import type { Lead, Organization } from "@prisma/client";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function sendOwnerNewLeadEmail(org: Organization, lead: Lead) {
  const from = process.env.EMAIL_FROM ?? "FlowCore <onboarding@resend.dev>";
  const subject = `New lead: ${lead.name}`;
  const text = [
    "New Lead Received",
    "",
    lead.name,
    `Interested in: ${lead.serviceInterested}`,
    lead.phone ? `Phone: ${lead.phone}` : undefined,
    lead.email ? `Email: ${lead.email}` : undefined,
    `Source: ${lead.source}`,
    "",
    `Organization: ${org.name}`,
  ]
    .filter(Boolean)
    .join("\n");

  if (!resend) {
    console.info("[email:skipped] RESEND_API_KEY not set\n", text);
    return;
  }

  try {
    await resend.emails.send({
      from,
      to: org.ownerEmail,
      subject,
      text,
    });
  } catch (err) {
    console.error("[email] owner notification failed", err);
  }
}

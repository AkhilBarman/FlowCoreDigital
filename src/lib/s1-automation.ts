import type { Lead, Organization } from "@prisma/client";

async function postJson(url: string, body: unknown) {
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

/** Fire-and-forget S1 scenario trigger after a lead is saved. Never throws. */
export async function triggerS1Automation(org: Organization, lead: Lead) {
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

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
    throw new Error(`Make webhook failed (${res.status}): ${text}`);
  }
}

export async function notifyMakeNewLead(org: Organization, lead: Lead) {
  if (!org.makeWebhookUrl) return;
  try {
    await postJson(org.makeWebhookUrl, {
      event: "lead.created",
      organization: { id: org.id, name: org.name, slug: org.slug },
      lead: {
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        service: lead.serviceInterested,
        source: lead.source,
        status: lead.status,
        appointmentBooked: lead.appointmentBooked,
        joined: lead.joined,
        automationActive: lead.automationActive,
        createdAt: lead.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("[make] new lead webhook failed", err);
  }
}

export async function notifyMakeAutomationStopped(org: Organization, lead: Lead) {
  if (!org.makeStopWebhookUrl) return;
  try {
    await postJson(org.makeStopWebhookUrl, {
      event: "lead.automation_stopped",
      organization: { id: org.id, name: org.name, slug: org.slug },
      lead: {
        id: lead.id,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        service: lead.serviceInterested,
        source: lead.source,
        status: lead.status,
        appointmentBooked: lead.appointmentBooked,
        joined: lead.joined,
        automationActive: lead.automationActive,
      },
      reason: "CONVERTED_OR_BOOKED",
    });
  } catch (err) {
    console.error("[make] stop automation webhook failed", err);
  }
}

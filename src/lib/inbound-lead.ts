import { createLeadPipeline } from "@/lib/leads-service";
import type { InboundLeadPayload } from "@/lib/validations";
import { sanitizeHtml } from "@/lib/security";

export type InboundLeadCreateResult =
  | {
      ok: true;
      lead: Awaited<ReturnType<typeof createLeadPipeline>>;
    }
  | {
      ok: false;
      error: string;
      status: 400;
    };

export function normalizeInboundLeadFields(payload: InboundLeadPayload) {
  const phone = payload.phone?.trim() || null;
  const email =
    payload.email && payload.email.trim().length > 0
      ? payload.email.trim().toLowerCase()
      : null;

  // Sanitize custom fields object
  const cleanCustomFields: Record<string, unknown> = {};
  if (payload.customFields && typeof payload.customFields === "object") {
    const entries = Object.entries(payload.customFields).slice(0, 50);
    for (const [k, v] of entries) {
      const cleanKey = k.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 40);
      if (typeof v === "string") {
        cleanCustomFields[cleanKey] = sanitizeHtml(v.trim()).slice(0, 2500);
      } else if (typeof v === "number" || typeof v === "boolean") {
        cleanCustomFields[cleanKey] = v;
      }
    }
  }

  return {
    name: sanitizeHtml(payload.name.trim()).slice(0, 200),
    phone,
    email,
    serviceInterested: sanitizeHtml(payload.service.trim()).slice(0, 200),
    source: sanitizeHtml((payload.source || "Website Form").trim()).slice(0, 200),
    notes: payload.notes ? sanitizeHtml(payload.notes.trim()).slice(0, 3000) : null,
    customFields: cleanCustomFields,
  };
}

/** Shared lead creation for public intake and authenticated webhook ingestion. */
export async function createInboundLeadFromPayload(
  organizationId: string,
  payload: InboundLeadPayload,
): Promise<InboundLeadCreateResult> {
  const fields = normalizeInboundLeadFields(payload);

  if (fields.phone && fields.phone.length < 5) {
    return { ok: false, error: "Phone is too short", status: 400 };
  }

  const lead = await createLeadPipeline({
    organizationId,
    ...fields,
  });

  return { ok: true, lead };
}

export function formatInboundLeadSuccess(
  lead: Awaited<ReturnType<typeof createLeadPipeline>>,
) {
  return {
    ok: true as const,
    leadId: lead.id,
    automationActive: lead.automationActive,
  };
}

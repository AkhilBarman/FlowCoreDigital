import { createLeadPipeline } from "@/lib/leads-service";
import type { InboundLeadPayload } from "@/lib/validations";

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

  return {
    name: payload.name.trim(),
    phone,
    email,
    serviceInterested: payload.service.trim(),
    source: (payload.source || "Website Form").trim(),
    notes: payload.notes?.trim() || null,
    customFields: payload.customFields || {},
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

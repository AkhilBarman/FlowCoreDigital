import { prisma } from "@/lib/prisma";
import { corsJsonResponse, corsPreflightResponse } from "@/lib/api-cors";
import { createLeadPipeline } from "@/lib/leads-service";
import { inboundLeadSchema } from "@/lib/validations";

export const runtime = "nodejs";

/** Browser CORS preflight (required before cross-origin POST with custom headers). */
export function OPTIONS() {
  return corsPreflightResponse();
}

export async function POST(req: Request) {
  const slug = req.headers.get("x-flowcore-organization-slug");
  const secret = req.headers.get("x-flowcore-webhook-secret");

  if (!slug || !secret) {
    return corsJsonResponse(
      { error: "Missing X-FlowCore-Organization-Slug or X-FlowCore-Webhook-Secret" },
      { status: 401 },
    );
  }

  const org = await prisma.organization.findUnique({ where: { slug } });
  if (!org || org.webhookSecret !== secret) {
    return corsJsonResponse({ error: "Invalid credentials" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return corsJsonResponse({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = inboundLeadSchema.safeParse(json);
  if (!parsed.success) {
    return corsJsonResponse(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  const phone = payload.phone?.trim() || null;
  const email =
    payload.email && payload.email.trim().length > 0
      ? payload.email.trim().toLowerCase()
      : null;

  if (phone && phone.length < 5) {
    return corsJsonResponse({ error: "Phone is too short" }, { status: 400 });
  }

  const lead = await createLeadPipeline({
    organizationId: org.id,
    name: payload.name.trim(),
    phone,
    email,
    serviceInterested: payload.service.trim(),
    source: payload.source.trim(),
  });

  return corsJsonResponse(
    {
      ok: true,
      leadId: lead.id,
      automationActive: lead.automationActive,
    },
    { status: 201 },
  );
}

import {
  WEBHOOK_CORS_HEADERS,
  corsPreflightResponse,
  webhookCorsJsonResponse,
} from "@/lib/api-cors";
import {
  createInboundLeadFromPayload,
  formatInboundLeadSuccess,
} from "@/lib/inbound-lead";
import { prisma } from "@/lib/prisma";
import { inboundLeadSchema } from "@/lib/validations";

export const runtime = "nodejs";

export function OPTIONS() {
  return corsPreflightResponse(WEBHOOK_CORS_HEADERS);
}

/** Protected server-to-server ingestion (Make, backends) — requires webhook headers. */
export async function POST(req: Request) {
  const slug = req.headers.get("x-flowcore-organization-slug");
  const secret = req.headers.get("x-flowcore-webhook-secret");

  if (!slug || !secret) {
    return webhookCorsJsonResponse(
      { error: "Missing X-FlowCore-Organization-Slug or X-FlowCore-Webhook-Secret" },
      { status: 401 },
    );
  }

  const org = await prisma.organization.findUnique({ where: { slug } });
  if (!org || org.webhookSecret !== secret) {
    return webhookCorsJsonResponse({ error: "Invalid credentials" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return webhookCorsJsonResponse({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = inboundLeadSchema.safeParse(json);
  if (!parsed.success) {
    return webhookCorsJsonResponse(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await createInboundLeadFromPayload(org.id, parsed.data);
  if (!result.ok) {
    return webhookCorsJsonResponse({ error: result.error }, { status: result.status });
  }

  return webhookCorsJsonResponse(formatInboundLeadSuccess(result.lead), { status: 201 });
}

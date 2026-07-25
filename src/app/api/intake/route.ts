import { corsJsonResponse, corsPreflightResponse } from "@/lib/api-cors";
import {
  createInboundLeadFromPayload,
  formatInboundLeadSuccess,
} from "@/lib/inbound-lead";
import { prisma } from "@/lib/prisma";
import { publicIntakeSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

/** Browser CORS preflight (required before cross-origin POST with JSON body). */
export function OPTIONS() {
  return corsPreflightResponse();
}

/** Public lead intake — organizationSlug + lead fields in JSON body (no webhook secret). */
export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rateCheck = checkRateLimit(`intake:${clientIp}`, 30, 60 * 1000);
  if (!rateCheck.allowed) {
    return rateLimitExceededResponse(rateCheck.resetMs);
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return corsJsonResponse({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = publicIntakeSchema.safeParse(json);
  if (!parsed.success) {
    return corsJsonResponse(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { organizationSlug, ...leadPayload } = parsed.data;

  const org = await prisma.organization.findUnique({
    where: { slug: organizationSlug },
  });
  if (!org) {
    return corsJsonResponse({ error: "Organization not found" }, { status: 404 });
  }

  const result = await createInboundLeadFromPayload(org.id, leadPayload);
  if (!result.ok) {
    return corsJsonResponse({ error: result.error }, { status: result.status });
  }

  return corsJsonResponse(formatInboundLeadSuccess(result.lead), { status: 201 });
}

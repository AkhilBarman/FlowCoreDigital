import { corsJsonResponse, corsPreflightResponse } from "@/lib/api-cors";
import {
  createInboundLeadFromPayload,
  formatInboundLeadSuccess,
} from "@/lib/inbound-lead";
import { prisma } from "@/lib/prisma";
import { publicIntakeSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

import { parseFormConfig } from "@/lib/form-config";

export const runtime = "nodejs";

/** Browser CORS preflight (required before cross-origin POST with JSON body). */
export function OPTIONS() {
  return corsPreflightResponse();
}

/** Public form configuration lookup by organizationSlug */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") || url.searchParams.get("organizationSlug");
  if (!slug) {
    return corsJsonResponse({ error: "Missing 'slug' query parameter" }, { status: 400 });
  }

  const org = await prisma.organization.findUnique({
    where: { slug: slug.trim() },
    select: {
      name: true,
      slug: true,
      businessType: true,
      formConfig: true,
    },
  });

  if (!org) {
    return corsJsonResponse({ error: "Organization not found" }, { status: 404 });
  }

  const config = parseFormConfig(org.formConfig, org.businessType);

  return corsJsonResponse({
    organizationName: org.name,
    organizationSlug: org.slug,
    config,
  });
}

/** Public lead intake — organizationSlug + lead fields in JSON body (no webhook secret). */
export async function POST(req: Request) {
  const clientIp = getClientIp(req);
  const rateCheck = checkRateLimit(`intake:${clientIp}`, 30, 60 * 1000);
  if (!rateCheck.allowed) {
    return corsJsonResponse(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil(rateCheck.resetMs / 1000).toString(),
        },
      }
    );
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

  // Anti-Bot Honeypot Defense: Discard automated bot submissions silently
  if (leadPayload.honeypot && leadPayload.honeypot.trim().length > 0) {
    console.warn(`[intake:bot_filtered] Honeypot triggered from IP ${clientIp} for slug ${organizationSlug}`);
    return corsJsonResponse(
      {
        ok: true,
        leadId: "filtered_bot",
        automationActive: false,
      },
      { status: 201 }
    );
  }

  const org = await prisma.organization.findUnique({
    where: { slug: organizationSlug },
  });
  if (!org) {
    return corsJsonResponse({ error: "Organization not found" }, { status: 404 });
  }

  // If client website sent their CSS/theme branding, persist/update it so the immediate welcome email and future follow-ups use their colors & font
  if (leadPayload.branding && (leadPayload.branding.primaryColor || leadPayload.branding.fontFamily)) {
    try {
      let existingData: Record<string, unknown> = {};
      if (org.onboardingNotes) {
        try {
          existingData = JSON.parse(org.onboardingNotes.trim());
        } catch {
          existingData = { notes: org.onboardingNotes };
        }
      }
      const updatedNotes = JSON.stringify({
        ...existingData,
        branding: {
          ...(typeof existingData.branding === "object" && existingData.branding !== null
            ? existingData.branding
            : {}),
          ...leadPayload.branding,
        },
      });
      await prisma.organization.update({
        where: { id: org.id },
        data: { onboardingNotes: updatedNotes },
      });
    } catch (e) {
      console.warn("[intake] failed to update org branding", e);
    }
  }

  const result = await createInboundLeadFromPayload(org.id, leadPayload);
  if (!result.ok) {
    return corsJsonResponse({ error: result.error }, { status: result.status });
  }

  return corsJsonResponse(formatInboundLeadSuccess(result.lead), { status: 201 });
}

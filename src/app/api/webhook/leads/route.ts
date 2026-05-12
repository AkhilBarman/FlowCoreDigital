import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { inboundLeadSchema } from "@/lib/validations";
import { createLeadPipeline } from "@/lib/leads-service";

export const runtime = "nodejs";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, X-FlowCore-Organization-Slug, X-FlowCore-Webhook-Secret",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(req: Request) {
  const slug = req.headers.get("x-flowcore-organization-slug");
  const secret = req.headers.get("x-flowcore-webhook-secret");

  if (!slug || !secret) {
    return NextResponse.json(
      { error: "Missing X-FlowCore-Organization-Slug or X-FlowCore-Webhook-Secret" },
      { status: 401, headers: corsHeaders() },
    );
  }

  const org = await prisma.organization.findUnique({ where: { slug } });
  if (!org || org.webhookSecret !== secret) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401, headers: corsHeaders() });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: corsHeaders() });
  }

  const parsed = inboundLeadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400, headers: corsHeaders() },
    );
  }

  const payload = parsed.data;
  const phone = payload.phone?.trim() || null;
  const email =
    payload.email && payload.email.trim().length > 0
      ? payload.email.trim().toLowerCase()
      : null;

  if (phone && phone.length < 5) {
    return NextResponse.json({ error: "Phone is too short" }, { status: 400, headers: corsHeaders() });
  }

  const lead = await createLeadPipeline({
    organizationId: org.id,
    name: payload.name.trim(),
    phone,
    email,
    serviceInterested: payload.service.trim(),
    source: payload.source.trim(),
  });

  return NextResponse.json(
    {
      ok: true,
      leadId: lead.id,
      automationActive: lead.automationActive,
    },
    { status: 201, headers: corsHeaders() },
  );
}

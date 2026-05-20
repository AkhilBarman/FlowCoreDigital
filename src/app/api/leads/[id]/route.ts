import { NextResponse } from "next/server";
import { requireOrgUser } from "@/lib/user-sync";
import { patchLeadSchema } from "@/lib/validations";
import { updateLeadForOrganization } from "@/lib/leads-service";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Params) {
  const { id } = await ctx.params;
  const apiKey = req.headers.get("x-api-key");

  if (apiKey !== process.env.MAKE_API_KEY) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  let organizationId: string | null = null;

  // 1. Try to authenticate via Webhook headers (Make.com flow)
  const slug = req.headers.get("x-flowcore-organization-slug");

  if (slug) {
    const org = await prisma.organization.findUnique({
      where: { slug },
    });
    if (!org) {
      return NextResponse.json({ error: "Invalid organization slug" }, { status: 401 });
    }
    organizationId = org.id;
  } else {
    // 2. Fallback to Clerk session auth (for dashboard / browser)
    try {
      const user = await requireOrgUser();
      organizationId = user.organizationId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unauthorized";
      const status = message === "No organization" ? 403 : 401;
      return NextResponse.json({ error: message }, { status });
    }
  }

  // 3. Fetch lead and ensure it belongs to the authenticated organization
  try {
    const lead = await prisma.lead.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    return NextResponse.json({ lead });
  } catch (error) {
    console.error("Error fetching lead:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, ctx: Params) {
  let user;
  try {
    user = await requireOrgUser();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    const status = message === "No organization" ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }

  const { id } = await ctx.params;

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchLeadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const lastFollowUpAt =
    parsed.data.lastFollowUpAt === undefined
      ? undefined
      : parsed.data.lastFollowUpAt
        ? new Date(parsed.data.lastFollowUpAt)
        : null;

  const updated = await updateLeadForOrganization(user.organizationId, id, {
    status: parsed.data.status,
    joined: parsed.data.joined,
    lastFollowUpAt,
  });

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ lead: updated });
}


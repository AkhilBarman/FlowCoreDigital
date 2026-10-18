import { NextResponse } from "next/server";
import { requireOrgUser } from "@/lib/user-sync";
import { patchLeadSchema } from "@/lib/validations";
import { updateLeadForOrganization } from "@/lib/leads-service";
import { prisma } from "@/lib/prisma";
import { timingSafeCompare } from "@/lib/security";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Params) {
  const { id } = await ctx.params;

  // API authentication: Supports Make.com API key or authenticated dashboard user
  const apiKey =
    req.headers.get("x-api-key") ||
    req.headers.get("x-make-api-key") ||
    new URL(req.url).searchParams.get("apiKey");

  const expectedKey = process.env.MAKE_API_KEY;
  let organizationId: string | null = null;

  if (apiKey) {
    if (!expectedKey || !timingSafeCompare(apiKey, expectedKey)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Try Make.com organization header
    const organizationName = req.headers.get(
      "x-flowcore-organization-name"
    );

    if (organizationName) {
      const org = await prisma.organization.findFirst({
        where: {
          name: organizationName,
        },
      });

      if (!org) {
        return NextResponse.json(
          { error: "Invalid organization name" },
          { status: 401 }
        );
      }

      organizationId = org.id;
    }
  } else {
    // Authenticated dashboard user session
    try {
      const user = await requireOrgUser();
      organizationId = user.organizationId;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unauthorized";

      const status =
        message === "No organization" ? 403 : 401;

      return NextResponse.json(
        { error: message },
        { status }
      );
    }
  }

  // Fetch latest lead from DB
  try {
    const lead = await prisma.lead.findFirst({
      where: {
        id,
        ...(organizationId ? { organizationId } : {}),
      },
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      lead,
    });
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

export async function DELETE(req: Request, ctx: Params) {
  let user;
  try {
    user = await requireOrgUser();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    const status = message === "No organization" ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }

  const { id } = await ctx.params;

  try {
    const lead = await prisma.lead.findUnique({
      where: { id },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (lead.organizationId !== user.organizationId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.lead.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting lead:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}



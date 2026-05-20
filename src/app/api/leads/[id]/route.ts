import { NextResponse } from "next/server";
import { requireOrgUser } from "@/lib/user-sync";
import { patchLeadSchema } from "@/lib/validations";
import { updateLeadForOrganization } from "@/lib/leads-service";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Params) {
  const { id } = await ctx.params;

  const apiKey = req.headers.get("x-api-key");

  return NextResponse.json({
    success: true,
    leadId: id,
    receivedApiKey: apiKey,
    expectedApiKey: process.env.MAKE_API_KEY,
  });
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


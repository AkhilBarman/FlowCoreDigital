import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireOrgUser } from "@/lib/user-sync";
import { patchLeadSchema } from "@/lib/validations";
import { updateLeadForOrganization } from "@/lib/leads-service";

type Params = { params: Promise<{ id: string }> };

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
    appointmentBooked: parsed.data.appointmentBooked,
    joined: parsed.data.joined,
    lastFollowUpAt,
  });

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/reports");

  return NextResponse.json({ lead: updated });
}

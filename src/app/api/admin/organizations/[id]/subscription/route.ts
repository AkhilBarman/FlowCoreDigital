import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/user-sync";
import { patchSubscriptionSchema } from "@/lib/validations";
import { logSubscriptionAuditAction } from "@/lib/audit-log";

type Props = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Props) {
  let user;
  try {
    user = await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const existingOrg = await prisma.organization.findUnique({
    where: { id },
  });

  if (!existingOrg) {
    return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSubscriptionSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const updateData: Record<string, unknown> = {};

  if (data.subscriptionPlan !== undefined) updateData.subscriptionPlan = data.subscriptionPlan;
  if (data.subscriptionStatus !== undefined) updateData.subscriptionStatus = data.subscriptionStatus;
  if (data.subscriptionStartedAt !== undefined)
    updateData.subscriptionStartedAt = data.subscriptionStartedAt ? new Date(data.subscriptionStartedAt) : null;
  if (data.subscriptionExpiresAt !== undefined)
    updateData.subscriptionExpiresAt = data.subscriptionExpiresAt ? new Date(data.subscriptionExpiresAt) : null;
  if (data.paymentDueAt !== undefined)
    updateData.paymentDueAt = data.paymentDueAt ? new Date(data.paymentDueAt) : null;
  if (data.pastDueSince !== undefined)
    updateData.pastDueSince = data.pastDueSince ? new Date(data.pastDueSince) : null;
  if (data.suspendedAt !== undefined)
    updateData.suspendedAt = data.suspendedAt ? new Date(data.suspendedAt) : null;

  const updatedOrg = await prisma.organization.update({
    where: { id },
    data: updateData,
  });

  logSubscriptionAuditAction({
    action: "SUBSCRIPTION_UPDATED",
    organizationId: id,
    adminEmail: user.email,
    metadata: updateData,
  });

  return NextResponse.json({ organization: updatedOrg });
}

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

  // Evaluate target dates
  const newStartedAt = data.subscriptionStartedAt !== undefined
    ? (data.subscriptionStartedAt ? new Date(data.subscriptionStartedAt) : null)
    : existingOrg.subscriptionStartedAt;

  const newExpiresAt = data.subscriptionExpiresAt !== undefined
    ? (data.subscriptionExpiresAt ? new Date(data.subscriptionExpiresAt) : null)
    : existingOrg.subscriptionExpiresAt;

  const newPaymentDueAt = data.paymentDueAt !== undefined
    ? (data.paymentDueAt ? new Date(data.paymentDueAt) : null)
    : existingOrg.paymentDueAt;

  // Validation: subscriptionExpiresAt must not be before subscriptionStartedAt
  if (newStartedAt && newExpiresAt && newExpiresAt.getTime() < newStartedAt.getTime()) {
    return NextResponse.json(
      { error: "Subscription expiry date cannot be earlier than start date." },
      { status: 400 }
    );
  }

  const updateData: Record<string, unknown> = {
    subscriptionStartedAt: newStartedAt,
    subscriptionExpiresAt: newExpiresAt,
    paymentDueAt: newPaymentDueAt,
  };

  // Editing dates alone MUST NOT change subscriptionStatus
  // Status remains existingOrg.subscriptionStatus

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

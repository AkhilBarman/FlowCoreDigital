import { NextResponse } from "next/server";
import { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/user-sync";
import { logSubscriptionAuditAction } from "@/lib/audit-log";

type Props = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Props) {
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

  const now = new Date();

  let subscriptionStartedAt = existingOrg.subscriptionStartedAt ?? now;
  let subscriptionExpiresAt = existingOrg.subscriptionExpiresAt;
  let paymentDueAt = existingOrg.paymentDueAt;

  if (!subscriptionExpiresAt || subscriptionExpiresAt <= now) {
    subscriptionStartedAt = now;
    subscriptionExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    paymentDueAt = subscriptionExpiresAt;
  }

  const updatedOrg = await prisma.organization.update({
    where: { id },
    data: {
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      pastDueSince: null,
      suspendedAt: null,
      subscriptionStartedAt,
      subscriptionExpiresAt,
      paymentDueAt,
    },
  });

  logSubscriptionAuditAction({
    action: "SUBSCRIPTION_REACTIVATED",
    organizationId: id,
    adminEmail: user.email,
    metadata: {
      previousStatus: existingOrg.subscriptionStatus,
      newStatus: SubscriptionStatus.ACTIVE,
      subscriptionExpiresAt,
    },
  });

  return NextResponse.json({ organization: updatedOrg });
}

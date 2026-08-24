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

  let subscriptionExpiresAt = existingOrg.subscriptionExpiresAt;
  if (!subscriptionExpiresAt || subscriptionExpiresAt <= now) {
    subscriptionExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  }

  const updatedOrg = await prisma.organization.update({
    where: { id },
    data: {
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      pastDueSince: null,
      suspendedAt: null,
      subscriptionExpiresAt,
      paymentDueAt: subscriptionExpiresAt,
    },
  });

  logSubscriptionAuditAction({
    action: "SUBSCRIPTION_REACTIVATED",
    organizationId: id,
    adminEmail: user.email,
    metadata: {
      subscriptionExpiresAt,
    },
  });

  return NextResponse.json({ organization: updatedOrg });
}

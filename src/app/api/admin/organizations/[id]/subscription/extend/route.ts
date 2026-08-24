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
  let baseDate = now;

  if (existingOrg.subscriptionExpiresAt && existingOrg.subscriptionExpiresAt > now) {
    baseDate = existingOrg.subscriptionExpiresAt;
  }

  const newExpiry = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);

  const updatedOrg = await prisma.organization.update({
    where: { id },
    data: {
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      subscriptionExpiresAt: newExpiry,
      paymentDueAt: newExpiry,
      pastDueSince: null,
      suspendedAt: null,
    },
  });

  logSubscriptionAuditAction({
    action: "SUBSCRIPTION_EXTENDED",
    organizationId: id,
    adminEmail: user.email,
    metadata: {
      previousExpiry: existingOrg.subscriptionExpiresAt,
      newExpiry,
      daysAdded: 30,
    },
  });

  return NextResponse.json({ organization: updatedOrg });
}

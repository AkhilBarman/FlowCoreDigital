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
  // Retain existing pastDueSince if already set to avoid overwriting on repeated calls
  const pastDueSince = existingOrg.pastDueSince ?? now;

  const updatedOrg = await prisma.organization.update({
    where: { id },
    data: {
      subscriptionStatus: SubscriptionStatus.PAST_DUE,
      pastDueSince,
    },
  });

  logSubscriptionAuditAction({
    action: "SUBSCRIPTION_MARKED_PAST_DUE",
    organizationId: id,
    adminEmail: user.email,
    metadata: {
      pastDueSince,
    },
  });

  return NextResponse.json({ organization: updatedOrg });
}

import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { syncAppUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { evaluateSubscriptionStatus } from "@/lib/subscription";
import { DashboardChrome } from "@/components/dashboard/dashboard-chrome";
import { InactiveSubscriptionNotice } from "@/components/subscription/inactive-subscription-notice";

const orgSubscriptionSelect = {
  subscriptionPlan: true,
  subscriptionStatus: true,
  subscriptionStartedAt: true,
  subscriptionExpiresAt: true,
  paymentDueAt: true,
  pastDueSince: true,
  suspendedAt: true,
} as const;

export async function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await syncAppUser();
  if (!user) {
    redirect("/sign-in");
  }

  // Super Admins are never blocked by subscription enforcement
  if (user.role === UserRole.SUPER_ADMIN) {
    redirect("/admin");
  }

  // Client users with an organization: check subscription access
  if (user.organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: orgSubscriptionSelect,
    });

    if (org) {
      const access = evaluateSubscriptionStatus(org);
      if (!access.isAccessAllowed) {
        // Render clean inactive page — no error, no internal data exposed
        return <InactiveSubscriptionNotice />;
      }
    }
  }

  return <DashboardChrome user={user}>{children}</DashboardChrome>;
}

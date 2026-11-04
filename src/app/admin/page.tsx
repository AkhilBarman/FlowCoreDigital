import { prisma } from "@/lib/prisma";
import { SubscriptionStatus } from "@prisma/client";
import { Building2 } from "lucide-react";
import {
  OrganizationsListClient,
  type AdminOrganizationRow,
  type AdminPlatformMetrics,
} from "@/components/admin/organizations-list-client";

export default async function AdminHomePage() {
  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      ownerEmail: true,
      businessType: true,
      subscriptionStatus: true,
      subscriptionExpiresAt: true,
      _count: { select: { leads: true, users: true } },
    },
  });

  const metrics: AdminPlatformMetrics = {
    total: organizations.length,
    trial: organizations.filter((o) => o.subscriptionStatus === SubscriptionStatus.TRIAL).length,
    active: organizations.filter((o) => o.subscriptionStatus === SubscriptionStatus.ACTIVE).length,
    pastDue: organizations.filter((o) => o.subscriptionStatus === SubscriptionStatus.PAST_DUE).length,
    suspended: organizations.filter((o) => o.subscriptionStatus === SubscriptionStatus.SUSPENDED).length,
    expired: organizations.filter((o) => o.subscriptionStatus === SubscriptionStatus.EXPIRED).length,
  };

  const rows: AdminOrganizationRow[] = organizations.map((org) => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    ownerEmail: org.ownerEmail,
    businessType: org.businessType,
    subscriptionStatus: org.subscriptionStatus,
    subscriptionExpiresAt: org.subscriptionExpiresAt?.toISOString() ?? null,
    leadCount: org._count.leads,
    userCount: org._count.users,
  }));

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-2xs">
            <Building2 className="size-3.5 text-primary" />
            <span>Platform Control & Super Admin</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Super Admin
        </h1>
        <p className="max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Platform overview, organization lifecycle, and multi-tenant access control.
        </p>
      </div>

      <OrganizationsListClient organizations={rows} metrics={metrics} />
    </div>
  );
}

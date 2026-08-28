import { prisma } from "@/lib/prisma";
import { SubscriptionStatus } from "@prisma/client";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Super Admin
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Platform overview, organization lifecycle, and tenant management.
        </p>
      </div>

      <OrganizationsListClient organizations={rows} metrics={metrics} />
    </div>
  );
}

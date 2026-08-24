import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import {
  computeOrgReportMetrics,
  getNewLeadsPerDaySeries,
  upsertOrgReportForUtcDate,
} from "@/lib/reports-service";

const ReportsPageClient = dynamic(
  () =>
    import("@/components/dashboard/reports-page-client").then((m) => ({
      default: m.ReportsPageClient,
    })),
  { ssr: true },
);

export async function ReportsContent() {
  const user = await syncAppUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (user.role === UserRole.SUPER_ADMIN) {
    redirect("/admin");
  }
  if (!user.organizationId) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center shadow-sm backdrop-blur-md">
        <p className="text-sm font-medium text-foreground">Reports unlock after onboarding</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Once your account is linked to an organization, performance snapshots will appear
          here.
        </p>
      </div>
    );
  }

  const organizationId = user.organizationId;

  const live = await computeOrgReportMetrics(organizationId);

  const upsertToday =
    live.totalLeads > 0
      ? upsertOrgReportForUtcDate(organizationId, new Date(), live)
      : Promise.resolve();

  const [, newLeadsByDay] = await Promise.all([
    upsertToday,
    getNewLeadsPerDaySeries(organizationId, 90),
  ]);

  const reports = await prisma.report.findMany({
    where: { organizationId },
    orderBy: { reportDate: "desc" },
    take: 60,
    select: {
      id: true,
      reportDate: true,
      totalLeads: true,
      contactedLeads: true,
      joinedCustomers: true,
    },
  });

  const serialized = reports.map((r) => ({
    id: r.id,
    reportDate: r.reportDate.toISOString(),
    totalLeads: r.totalLeads,
    contactedLeads: r.contactedLeads,
    joinedCustomers: r.joinedCustomers,
  }));

  const contactedRate =
    live.totalLeads === 0 ? 0 : live.contactedLeads / live.totalLeads;
  const conversionRate =
    live.totalLeads === 0 ? 0 : live.joinedCustomers / live.totalLeads;

  return (
    <ReportsPageClient
      reports={serialized}
      liveMetrics={{
        ...live,
        contactedRate,
        conversionRate,
      }}
      newLeadsByDay={newLeadsByDay}
    />
  );
}

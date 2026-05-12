import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import {
  computeOrgReportMetrics,
  getNewLeadsPerDaySeries,
  upsertOrgReportForUtcDate,
} from "@/lib/reports-service";
import { ReportsPageClient } from "@/components/dashboard/reports-page-client";

export default async function ReportsPage() {
  const user = await syncAppUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (!user.organizationId) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center shadow-sm backdrop-blur-md">
        <p className="text-sm font-medium text-foreground">Reports unlock after onboarding</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Once your account is linked to an organization, performance snapshots will
          appear here.
        </p>
      </div>
    );
  }

  const organizationId = user.organizationId;

  const leadCount = await prisma.lead.count({
    where: { organizationId },
  });

  if (leadCount > 0) {
    await upsertOrgReportForUtcDate(organizationId, new Date());
  }

  const [reports, live, newLeadsByDay] = await Promise.all([
    prisma.report.findMany({
      where: { organizationId },
      orderBy: { reportDate: "desc" },
      take: 60,
    }),
    computeOrgReportMetrics(organizationId),
    getNewLeadsPerDaySeries(organizationId, 90),
  ]);

  const serialized = reports.map((r) => ({
    id: r.id,
    reportDate: r.reportDate.toISOString(),
    totalLeads: r.totalLeads,
    appointmentsBooked: r.appointmentsBooked,
    joinedCustomers: r.joinedCustomers,
    pendingFollowUps: r.pendingFollowUps,
  }));

  const appointmentRate =
    live.totalLeads === 0 ? 0 : live.appointmentsBooked / live.totalLeads;
  const conversionRate =
    live.totalLeads === 0 ? 0 : live.joinedCustomers / live.totalLeads;

  return (
    <ReportsPageClient
      reports={serialized}
      liveMetrics={{
        ...live,
        appointmentRate,
        conversionRate,
      }}
      newLeadsByDay={newLeadsByDay}
    />
  );
}

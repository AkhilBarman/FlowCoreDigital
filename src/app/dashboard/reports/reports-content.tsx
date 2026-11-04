import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { BarChart3 } from "lucide-react";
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
  if (!user.organizationId) {
    return (
      <div className="rounded-xl border border-border/70 bg-card p-8 sm:p-12 text-center shadow-xs space-y-3">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
          <BarChart3 className="size-6" />
        </div>
        <h3 className="text-base font-bold text-foreground">Performance Telemetry Locked</h3>
        <p className="mx-auto max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Once your account is linked to an active workspace organization, nightly snapshot trends, contact velocity, and conversion analytics will appear here.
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

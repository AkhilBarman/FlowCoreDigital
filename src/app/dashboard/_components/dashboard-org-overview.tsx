import { subDays } from "date-fns";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeOrgReportMetrics,
  upsertOrgReportForUtcDate,
} from "@/lib/reports-service";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export async function DashboardOrgOverview({ orgId }: { orgId: string }) {
  const since = subDays(new Date(), 7);

  const [newLeads, metrics] = await Promise.all([
    prisma.lead.count({
      where: {
        organizationId: orgId,
        createdAt: { gte: since },
      },
    }),
    computeOrgReportMetrics(orgId),
  ]);

  const { totalLeads, contactedLeads, joinedCustomers } = metrics;

  if (totalLeads > 0) {
    after(() => {
      void upsertOrgReportForUtcDate(orgId, new Date(), metrics).catch(() => {});
    });
  }

  const stats = [
    { label: "Total leads", value: totalLeads, hint: "Every enquiry captured in your workspace" },
    { label: "New enquiries (7d)", value: newLeads, hint: "Leads captured in the last 7 days" },
    {
      label: "Contacted",
      value: contactedLeads,
      hint: "Leads you have reached out to",
    },
    {
      label: "Joined customers",
      value: joinedCustomers,
      hint: "People who became customers",
    },
  ];

  return <DashboardOverview stats={stats} />;
}

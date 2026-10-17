import { subDays } from "date-fns";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  upsertOrgReportForUtcDate,
} from "@/lib/reports-service";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export async function DashboardOrgOverview({ orgId }: { orgId: string }) {
  const since = subDays(new Date(), 7);

  const [org, totalLeads, newLeads, contactedLeads, joinedCustomers] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: orgId },
      select: { name: true, businessType: true },
    }),
    prisma.lead.count({
      where: { organizationId: orgId },
    }),
    prisma.lead.count({
      where: {
        organizationId: orgId,
        createdAt: { gte: since },
      },
    }),
    prisma.lead.count({
      where: {
        organizationId: orgId,
        status: "CONTACTED",
      },
    }),
    prisma.lead.count({
      where: {
        organizationId: orgId,
        status: "JOINED",
      },
    }),
  ]);

  if (totalLeads > 0) {
    after(() => {
      const metrics = { totalLeads, contactedLeads, joinedCustomers };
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

  return (
    <DashboardOverview
      stats={stats}
      orgName={org?.name}
      businessType={org?.businessType}
    />
  );
}

import { LeadStatus, Prisma } from "@prisma/client";
import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";

const ACTIVE_AUTOMATION_STATUSES: LeadStatus[] = [
  LeadStatus.NEW_LEAD,
  LeadStatus.CONTACTED,
];

/** Align `automationActive` with status when rows were saved before flag logic matched status. */
async function reconcileAutomationFlags(organizationId: string) {
  await prisma.$transaction([
    prisma.lead.updateMany({
      where: {
        organizationId,
        status: { in: ACTIVE_AUTOMATION_STATUSES },
        automationActive: false,
      },
      data: { automationActive: true },
    }),
    prisma.lead.updateMany({
      where: {
        organizationId,
        status: { in: [LeadStatus.JOINED, LeadStatus.NOT_INTERESTED] },
        automationActive: true,
      },
      data: { automationActive: false },
    }),
  ]);
}

export type OrgReportMetrics = {
  totalLeads: number;
  contactedLeads: number;
  joinedCustomers: number;
};

/** Live counts for an organization — same definitions as persisted daily reports. */
export async function computeOrgReportMetrics(
  organizationId: string,
): Promise<OrgReportMetrics> {
  await reconcileAutomationFlags(organizationId);

  const [totalLeads, contactedLeads, joinedCustomers] = await Promise.all([
    prisma.lead.count({ where: { organizationId } }),
    prisma.lead.count({
      where: { organizationId, status: LeadStatus.CONTACTED },
    }),
    prisma.lead.count({
      where: {
        organizationId,
        OR: [{ joined: true }, { status: LeadStatus.JOINED }],
      },
    }),
  ]);

  return {
    totalLeads,
    contactedLeads,
    joinedCustomers,
  };
}

function utcDateOnly(day: Date): Date {
  return new Date(
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()),
  );
}

/**
 * Upserts one organization's daily `Report` for the given UTC calendar day
 * using current lead state (idempotent).
 * Pass `precomputed` when metrics were already loaded to avoid duplicate counts.
 */
export async function upsertOrgReportForUtcDate(
  organizationId: string,
  day: Date,
  precomputed?: OrgReportMetrics,
): Promise<void> {
  const reportDate = utcDateOnly(day);
  const m =
    precomputed ?? (await computeOrgReportMetrics(organizationId));

  await prisma.report.upsert({
    where: {
      organizationId_reportDate: {
        organizationId,
        reportDate,
      },
    },
    create: {
      organizationId,
      reportDate,
      totalLeads: m.totalLeads,
      contactedLeads: m.contactedLeads,
      joinedCustomers: m.joinedCustomers,
    },
    update: {
      totalLeads: m.totalLeads,
      contactedLeads: m.contactedLeads,
      joinedCustomers: m.joinedCustomers,
    },
  });
}

/** Cron: refresh persisted snapshots for every organization for a UTC day. */
export async function upsertDailyReportsForUtcDate(day: Date) {
  const orgs = await prisma.organization.findMany({ select: { id: true } });
  for (const org of orgs) {
    await upsertOrgReportForUtcDate(org.id, day);
  }
}

export type DailyNewLeadPoint = { date: string; count: number };

/**
 * New leads grouped by UTC calendar day (createdAt), for trend charts when
 * historical snapshots are sparse.
 */
export async function getNewLeadsPerDaySeries(
  organizationId: string,
  daysBack: number,
): Promise<DailyNewLeadPoint[]> {
  const from = subDays(new Date(), daysBack);
  const rows = await prisma.$queryRaw<{ d: Date; c: bigint }[]>(Prisma.sql`
    SELECT
      ("createdAt" AT TIME ZONE 'UTC')::date AS d,
      COUNT(*)::bigint AS c
    FROM "Lead"
    WHERE "organizationId" = ${organizationId}
      AND "createdAt" >= ${from}
    GROUP BY 1
    ORDER BY 1 ASC
  `);

  return rows.map((r) => ({
    date: r.d.toISOString().slice(0, 10),
    count: Number(r.c),
  }));
}

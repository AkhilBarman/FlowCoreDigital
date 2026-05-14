import { FollowUpStatus, LeadStatus, Prisma } from "@prisma/client";
import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";

export type OrgReportMetrics = {
  totalLeads: number;
  appointmentsBooked: number;
  joinedCustomers: number;
  pendingFollowUps: number;
};

/** Live counts for an organization — same definitions as persisted daily reports. */
export async function computeOrgReportMetrics(
  organizationId: string,
): Promise<OrgReportMetrics> {
  const [totalLeads, appointmentsBooked, joinedCustomers, pendingFollowUps] =
    await Promise.all([
      prisma.lead.count({ where: { organizationId } }),
      prisma.lead.count({
        where: { organizationId, appointmentBooked: true },
      }),
      prisma.lead.count({
        where: {
          organizationId,
          OR: [{ joined: true }, { status: LeadStatus.JOINED }],
        },
      }),
      prisma.followUp.count({
        where: {
          status: FollowUpStatus.PENDING,
          lead: { organizationId },
        },
      }),
    ]);

  return {
    totalLeads,
    appointmentsBooked,
    joinedCustomers,
    pendingFollowUps,
  };
}

function utcDateOnly(day: Date): Date {
  return new Date(
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()),
  );
}

/**
 * Upserts one organization's daily `Report` for the given UTC calendar day
 * using current lead / follow-up state (idempotent).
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
      appointmentsBooked: m.appointmentsBooked,
      joinedCustomers: m.joinedCustomers,
      pendingFollowUps: m.pendingFollowUps,
    },
    update: {
      totalLeads: m.totalLeads,
      appointmentsBooked: m.appointmentsBooked,
      joinedCustomers: m.joinedCustomers,
      pendingFollowUps: m.pendingFollowUps,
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

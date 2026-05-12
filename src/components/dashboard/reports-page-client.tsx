"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { format, parseISO } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

export type ReportRowSerializable = {
  id: string;
  reportDate: string;
  totalLeads: number;
  appointmentsBooked: number;
  joinedCustomers: number;
  pendingFollowUps: number;
};

export type LiveMetricsSerializable = {
  totalLeads: number;
  appointmentsBooked: number;
  joinedCustomers: number;
  pendingFollowUps: number;
  appointmentRate: number;
  conversionRate: number;
};

export type DailyNewLeadSerializable = { date: string; count: number };

const ReportsCharts = dynamic(
  () => import("./reports-charts").then((m) => m.ReportsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[316px] w-full rounded-2xl" />
        <Skeleton className="h-[316px] w-full rounded-2xl" />
        <Skeleton className="h-[280px] w-full rounded-2xl lg:col-span-2" />
      </div>
    ),
  },
);

export function ReportsPageClient({
  reports,
  liveMetrics,
  newLeadsByDay,
}: {
  reports: ReportRowSerializable[];
  liveMetrics: LiveMetricsSerializable;
  newLeadsByDay: DailyNewLeadSerializable[];
}) {
  const hasAnyLeads =
    liveMetrics.totalLeads > 0 || newLeadsByDay.some((d) => d.count > 0);

  const snapshotTrend = useMemo(() => {
    const snapAsc = [...reports].sort(
      (a, b) => new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime(),
    );
    return snapAsc.map((r) => ({
      label: format(parseISO(r.reportDate), "MMM d"),
      total: r.totalLeads,
      appointments: r.appointmentsBooked,
      joined: r.joinedCustomers,
      pending: r.pendingFollowUps,
    }));
  }, [reports]);

  const newLeadChartData = useMemo(
    () =>
      newLeadsByDay.map((d) => ({
        label: format(parseISO(`${d.date}T12:00:00.000Z`), "MMM d"),
        count: d.count,
      })),
    [newLeadsByDay],
  );

  const kpiItems = useMemo(() => {
    const pct = (n: number) =>
      `${(n * 100).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
    return [
      {
        label: "Total leads",
        value: liveMetrics.totalLeads.toLocaleString(),
        sub: "Live workspace",
      },
      {
        label: "Appointments",
        value: liveMetrics.appointmentsBooked.toLocaleString(),
        sub: pct(liveMetrics.appointmentRate) + " of pipeline",
      },
      {
        label: "Joined",
        value: liveMetrics.joinedCustomers.toLocaleString(),
        sub: pct(liveMetrics.conversionRate) + " conversion",
      },
      {
        label: "Pending follow-ups",
        value: liveMetrics.pendingFollowUps.toLocaleString(),
        sub: "Automation queue",
      },
      {
        label: "Snapshot days",
        value: reports.length.toLocaleString(),
        sub: "Persisted daily rows",
      },
    ];
  }, [liveMetrics, reports.length]);

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="animate-in fade-in duration-200">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Reports</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Live workspace metrics plus daily snapshots. Totals refresh when leads change;
          the log stores end-of-day history for auditing and trends.
        </p>
      </div>

      <div className="grid animate-in fade-in slide-in-from-bottom-1 duration-200 grid-cols-2 gap-3 delay-75 lg:grid-cols-5">
        {kpiItems.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/90 to-muted/20 p-4 shadow-sm backdrop-blur-sm"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {k.label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums tracking-tight sm:text-xl">
              {k.value}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{k.sub}</p>
          </div>
        ))}
      </div>

      {!hasAnyLeads ? (
        <div className="rounded-2xl border border-dashed border-border/70 bg-muted/15 p-10 text-center">
          <p className="text-sm font-medium text-foreground">No lead data yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            When enquiries start flowing in, charts and the snapshot log will populate
            automatically.
          </p>
        </div>
      ) : (
        <ReportsCharts
          snapshotTrend={snapshotTrend}
          newLeadChartData={newLeadChartData}
        />
      )}

      <div className="animate-in fade-in slide-in-from-bottom-1 duration-200 overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm backdrop-blur-md delay-100">
        <div className="border-b border-border/50 bg-muted/30 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold tracking-tight">Daily snapshot log</h2>
          <p className="text-xs text-muted-foreground">
            Persisted totals (UTC date). Today&apos;s row updates whenever leads change.
          </p>
        </div>
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow className="border-border/60 hover:bg-transparent">
                <TableHead className="min-w-[120px] bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Date (UTC)
                </TableHead>
                <TableHead className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Total leads
                </TableHead>
                <TableHead className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Appointments
                </TableHead>
                <TableHead className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Joined
                </TableHead>
                <TableHead className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pending follow-ups
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-14 text-center">
                    <div className="mx-auto max-w-sm space-y-2">
                      <p className="text-sm font-medium text-foreground">No snapshots stored</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Live metrics above still reflect your workspace. Snapshots appear here
                        after the first save (automatic when leads exist).
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((r) => (
                  <TableRow
                    key={r.id}
                    className="group border-border/50 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="whitespace-nowrap font-medium">
                      {format(parseISO(r.reportDate), "yyyy-MM-dd")}
                    </TableCell>
                    <TableCell className="tabular-nums">{r.totalLeads}</TableCell>
                    <TableCell className="tabular-nums">{r.appointmentsBooked}</TableCell>
                    <TableCell className="tabular-nums">{r.joinedCustomers}</TableCell>
                    <TableCell className="tabular-nums">{r.pendingFollowUps}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
}

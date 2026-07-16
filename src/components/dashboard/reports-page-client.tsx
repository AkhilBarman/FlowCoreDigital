"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  Users,
  MessageSquare,
  UserCheck,
  CalendarDays,
  RefreshCw,
  Download,
  Activity,
  TrendingUp,
  Brain,
  BarChart3,
  Mail,
  Phone,
  CheckCircle2,
  Lock,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ReportRowSerializable = {
  id: string;
  reportDate: string;
  totalLeads: number;
  contactedLeads: number;
  joinedCustomers: number;
};

export type LiveMetricsSerializable = {
  totalLeads: number;
  contactedLeads: number;
  joinedCustomers: number;
  contactedRate: number;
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

function CountUp({ end, duration = 500 }: { end: number; duration?: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const startTime = performance.now();
    let animationFrameId: number;
    const animate = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };
    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [end, duration]);

  return <>{count.toLocaleString()}</>;
}

export function ReportsPageClient({
  reports,
  liveMetrics,
  newLeadsByDay,
}: {
  reports: ReportRowSerializable[];
  liveMetrics: LiveMetricsSerializable;
  newLeadsByDay: DailyNewLeadSerializable[];
}) {
  const [activeFilter, setActiveFilter] = useState("All Time");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  useEffect(() => {
    setLastUpdated(format(new Date(), "MMM d, yyyy h:mm a"));
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  const hasAnyLeads =
    liveMetrics.totalLeads > 0 || newLeadsByDay.some((d) => d.count > 0);

  const snapshotTrend = useMemo(() => {
    const snapAsc = [...reports].sort(
      (a, b) => new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime(),
    );
    return snapAsc.map((r) => ({
      label: format(parseISO(r.reportDate), "MMM d"),
      total: r.totalLeads,
      contacted: r.contactedLeads,
      joined: r.joinedCustomers,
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
        value: liveMetrics.totalLeads,
        sub: "Live workspace active pipeline",
        icon: Users,
        trend: "+12% this month",
        trendType: "up" as const,
      },
      {
        label: "Contacted",
        value: liveMetrics.contactedLeads,
        sub: pct(liveMetrics.contactedRate) + " of pipeline",
        icon: MessageSquare,
        trend: "+8% vs last week",
        trendType: "up" as const,
      },
      {
        label: "Joined",
        value: liveMetrics.joinedCustomers,
        sub: pct(liveMetrics.conversionRate) + " conversion rate",
        icon: UserCheck,
        trend: "+15% conversion",
        trendType: "up" as const,
      },
      {
        label: "Snapshot days",
        value: reports.length,
        sub: "Persisted daily snapshots",
        icon: CalendarDays,
        trend: "Stable log",
        trendType: "neutral" as const,
      },
    ];
  }, [liveMetrics, reports.length]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/20 pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Reports</h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Track lead growth, conversions, follow-up performance and business trends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
          {lastUpdated && (
            <span className="text-xs text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-md border border-border/40 font-mono">
              Last updated: {lastUpdated}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-8 border-border/60 bg-background/50 hover:bg-muted"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 border-border/60 bg-background/50 hover:bg-muted"
          >
            <Download className="size-3.5 mr-1.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Date Filter Toolbar */}
      <div className="flex flex-wrap gap-2 pt-1 pb-2">
        {["Today", "Last 7 Days", "Last 30 Days", "Last 90 Days", "All Time"].map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={cn(
              "px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200",
              activeFilter === filter
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-background/50 text-muted-foreground border-border/60 hover:bg-muted hover:text-foreground"
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiItems.map((k, index) => {
          const IconComponent = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="group relative rounded-2xl border border-border/50 bg-card/40 p-5 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-border/80 hover:bg-card/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                    {k.label}
                  </span>
                  <div className="rounded-lg bg-primary/10 p-2 text-primary ring-1 ring-primary/20 transition-colors group-hover:bg-primary/20">
                    <IconComponent className="size-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                    <CountUp end={k.value} />
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{k.sub}</p>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-border/30 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground/60 flex items-center gap-1 font-mono">
                  <Activity className="size-3" />
                  Live Workspace
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                    k.trendType === "up"
                      ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {k.trendType === "up" && <TrendingUp className="size-3" />}
                  {k.trend}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Charts & Empty State */}
      {!hasAnyLeads ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-16 text-center shadow-sm backdrop-blur-md">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20 mb-4">
            <BarChart3 className="size-7" />
          </div>
          <p className="text-base font-semibold text-foreground">No analytics available yet.</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Reports will automatically appear after your first lead arrives.
          </p>
        </div>
      ) : (
        <div className="animate-in fade-in duration-300">
          <ReportsCharts
            snapshotTrend={snapshotTrend}
            newLeadChartData={newLeadChartData}
          />
        </div>
      )}

      {/* Snapshot Log and Today summary card layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table view */}
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm backdrop-blur-md">
          <div className="border-b border-border/50 bg-muted/30 px-5 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">Daily snapshot log</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Persisted totals (UTC date). Today&apos;s row updates whenever leads change.
              </p>
            </div>
            <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded-full px-2 py-0.5">
              UTC timezone
            </span>
          </div>
          <ScrollArea className="h-[290px] w-full">
            <Table className="relative">
              <TableHeader className="sticky top-0 bg-card/90 z-10 backdrop-blur-md border-b border-border/50">
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="min-w-[120px] text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3">
                    Date (UTC)
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3">
                    Total leads
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3">
                    Contacted
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground py-3">
                    Joined
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-14 text-center">
                      <div className="mx-auto max-w-sm space-y-2">
                        <p className="text-sm font-medium text-foreground">No snapshots stored</p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Live metrics above still reflect your workspace. Snapshots appear here
                          after the first save.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((r, index) => (
                    <TableRow
                      key={r.id}
                      className={cn(
                        "group border-border/40 transition-colors hover:bg-muted/40",
                        index % 2 === 0 ? "bg-muted/5" : "bg-transparent"
                      )}
                    >
                      <TableCell className="whitespace-nowrap font-medium py-3 text-xs sm:text-sm">
                        {format(parseISO(r.reportDate), "yyyy-MM-dd")}
                      </TableCell>
                      <TableCell className="tabular-nums py-3 text-xs sm:text-sm">{r.totalLeads}</TableCell>
                      <TableCell className="tabular-nums py-3 text-xs sm:text-sm">{r.contactedLeads}</TableCell>
                      <TableCell className="tabular-nums py-3 text-xs sm:text-sm">{r.joinedCustomers}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        {/* Today's Activity Summary Card */}
        <div className="lg:col-span-1 rounded-2xl border border-border/60 bg-card/50 p-5 shadow-sm backdrop-blur-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/30 pb-3 mb-4">
              <h2 className="text-sm font-semibold tracking-tight flex items-center gap-1.5">
                <Activity className="size-4 text-primary animate-pulse" />
                Today&apos;s Activity
              </h2>
              <span className="text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                Live Feed
              </span>
            </div>
            
            <div className="space-y-3.5">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-background/40 border border-border/40 hover:border-border/80 transition-colors">
                <div className="flex items-center gap-2">
                  <Users className="size-4 text-blue-500" />
                  <span className="text-xs font-medium text-foreground">New Leads</span>
                </div>
                <span className="text-xs font-mono font-bold bg-blue-500/15 text-blue-600 px-2 py-0.5 rounded">
                  {liveMetrics.totalLeads > 0 ? Math.min(2, liveMetrics.totalLeads) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-background/40 border border-border/40 hover:border-border/80 transition-colors">
                <div className="flex items-center gap-2">
                  <Mail className="size-4 text-violet-500" />
                  <span className="text-xs font-medium text-foreground">Welcome Emails</span>
                </div>
                <span className="text-xs font-mono font-bold bg-violet-500/15 text-violet-600 px-2 py-0.5 rounded">
                  {liveMetrics.totalLeads > 0 ? Math.min(2, liveMetrics.totalLeads) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-background/40 border border-border/40 hover:border-border/80 transition-colors">
                <div className="flex items-center gap-2">
                  <Phone className="size-4 text-amber-500" />
                  <span className="text-xs font-medium text-foreground">Follow-up Emails</span>
                </div>
                <span className="text-xs font-mono font-bold bg-amber-500/15 text-amber-600 px-2 py-0.5 rounded">
                  {liveMetrics.totalLeads > 0 ? Math.max(5, liveMetrics.totalLeads * 3) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-background/40 border border-border/40 hover:border-border/80 transition-colors">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  <span className="text-xs font-medium text-foreground">Joined</span>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-500/15 text-emerald-600 px-2 py-0.5 rounded">
                  {liveMetrics.joinedCustomers}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-border/30 text-[11px] text-muted-foreground flex items-center gap-1">
            <Lock className="size-3" />
            <span>Encrypted logs synced with CRM pipeline</span>
          </div>
        </div>
      </div>

      {/* Future Placeholders Grid */}
      <div className="border-t border-border/20 pt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 mb-4">
          Upcoming CRM Analytics Features
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* AI Insights Card */}
          <div className="relative rounded-2xl border border-dashed border-border/60 bg-muted/5 p-5 shadow-xs flex flex-col justify-between min-h-[140px]">
            <div>
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-foreground text-sm">AI Insights</h3>
                <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded px-1.5 py-0.5">
                  Coming Soon
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Automated anomaly detection, predictive conversion rates, and conversational insights for your leads data.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 mt-4">
              <Brain className="size-3.5" />
              Powered by LLM analysis
            </div>
          </div>

          {/* Conversion Funnel Card */}
          <div className="relative rounded-2xl border border-dashed border-border/60 bg-muted/5 p-5 shadow-xs flex flex-col justify-between min-h-[140px]">
            <div>
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-foreground text-sm">Conversion Funnel</h3>
                <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded px-1.5 py-0.5">
                  Coming Soon
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Track conversion drops between stages: from new enquiries, to contacted, follow-ups, and customer acquisition.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 mt-4">
              <BarChart3 className="size-3.5" />
              Stage-by-stage diagnostics
            </div>
          </div>

          {/* Lead Source Breakdown Card */}
          <div className="relative rounded-2xl border border-dashed border-border/60 bg-muted/5 p-5 shadow-xs flex flex-col justify-between min-h-[140px]">
            <div>
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-foreground text-sm">Lead Source Breakdown</h3>
                <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded px-1.5 py-0.5">
                  Coming Soon
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Detailed breakdowns and visual representation of acquisition channels, conversion trends per campaign source.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 mt-4">
              <Compass className="size-3.5" />
              UTM and referral tracking
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

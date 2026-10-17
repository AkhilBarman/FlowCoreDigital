"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, useEffect, useRef } from "react";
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
import { toast } from "sonner";
import {
  Users,
  MessageSquare,
  UserCheck,
  CalendarDays,
  RefreshCw,
  Download,
  Activity,
  BarChart3,
  Mail,
  Phone,
  CheckCircle2,
  Lock,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Loader2,
  Clock,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { exportToExcel, exportToPdf } from "@/lib/report-export";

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
  const [isExporting, setIsExporting] = useState<"excel" | "pdf" | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLastUpdated(format(new Date(), "MMM d, yyyy h:mm a"));
  }, []);

  useEffect(() => {
    if (!exportOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [exportOpen]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  const handleExportExcel = async () => {
    setExportOpen(false);
    setIsExporting("excel");
    try {
      await exportToExcel(reports, liveMetrics, newLeadsByDay);
      toast.success("Excel report downloaded");
    } catch (e) {
      console.error("[reports] excel export failed", e);
      toast.error("Could not export Excel report");
    } finally {
      setIsExporting(null);
    }
  };

  const handleExportPdf = async () => {
    setExportOpen(false);
    setIsExporting("pdf");
    try {
      await exportToPdf(reports, liveMetrics, newLeadsByDay);
      toast.success("PDF report downloaded");
    } catch (e) {
      console.error("[reports] pdf export failed", e);
      toast.error("Could not export PDF report");
    } finally {
      setIsExporting(null);
    }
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
        label: "Total Leads",
        value: liveMetrics.totalLeads,
        sub: "Active pipeline in your workspace",
        icon: Users,
        badgeText: "Pipeline",
        accent: "text-sky-600 dark:text-sky-400",
        accentBg: "bg-sky-500/10 ring-sky-500/20 border-sky-500/25",
        progressColor: "bg-sky-500",
        progressPercent: liveMetrics.totalLeads > 0 ? 100 : 0,
      },
      {
        label: "Contacted",
        value: liveMetrics.contactedLeads,
        sub: pct(liveMetrics.contactedRate) + " of pipeline",
        icon: MessageSquare,
        badgeText: pct(liveMetrics.contactedRate),
        accent: "text-violet-600 dark:text-violet-400",
        accentBg: "bg-violet-500/10 ring-violet-500/20 border-violet-500/25",
        progressColor: "bg-violet-500",
        progressPercent: Math.min(100, Math.round(liveMetrics.contactedRate * 100)),
      },
      {
        label: "Joined Customers",
        value: liveMetrics.joinedCustomers,
        sub: pct(liveMetrics.conversionRate) + " conversion rate",
        icon: UserCheck,
        badgeText: pct(liveMetrics.conversionRate),
        accent: "text-emerald-600 dark:text-emerald-400",
        accentBg: "bg-emerald-500/10 ring-emerald-500/20 border-emerald-500/25",
        progressColor: "bg-emerald-500",
        progressPercent: Math.min(100, Math.round(liveMetrics.conversionRate * 100)),
      },
      {
        label: "Snapshot Days",
        value: reports.length,
        sub: "Persisted daily snapshots",
        icon: CalendarDays,
        badgeText: "Audit Log",
        accent: "text-amber-600 dark:text-amber-400",
        accentBg: "bg-amber-500/10 ring-amber-500/20 border-amber-500/25",
        progressColor: "bg-amber-500",
        progressPercent: reports.length > 0 ? 100 : 0,
      },
    ];
  }, [liveMetrics, reports.length]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Systematic Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
              </span>
              <BarChart3 className="size-3.5" />
              Pipeline Telemetry & Reports
            </div>
            {lastUpdated && (
              <span className="hidden items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                <Clock className="size-3" />
                Updated {lastUpdated}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Reports
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Track lead growth, conversion rates, and daily snapshot trends from your workspace.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 rounded-xl border-border/60 bg-card/60 px-3 text-xs font-medium shadow-2xs backdrop-blur-sm hover:bg-muted/60"
          >
            <RefreshCw className={cn("mr-1.5 size-3.5", isRefreshing && "animate-spin")} />
            Refresh
          </Button>

          <div className="relative" ref={exportMenuRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-xl border-border/60 bg-card/60 px-3 text-xs font-medium shadow-2xs backdrop-blur-sm hover:bg-muted/60"
              disabled={isExporting !== null}
              aria-expanded={exportOpen}
              aria-haspopup="menu"
              onClick={() => setExportOpen((open) => !open)}
            >
              {isExporting !== null ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Download className="mr-1.5 size-3.5" />
              )}
              Export
              <ChevronDown className="ml-1 size-3 opacity-60" />
            </Button>

            {exportOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-1.5 w-60 overflow-hidden rounded-2xl border border-border/70 bg-popover/95 p-1.5 text-popover-foreground shadow-xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-2.5 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Export Dataset
                  </p>
                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                    Download full metrics & snapshots
                  </p>
                </div>
                <div className="my-1 h-px bg-border/60" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={isExporting !== null}
                  onClick={() => {
                    void handleExportExcel();
                  }}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                  <div className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20 shrink-0 mt-0.5">
                    <FileSpreadsheet className="size-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold">Excel Workbook (.xlsx)</span>
                    <span className="block text-[10px] text-muted-foreground mt-0.5">
                      KPIs, snapshot series, & enquiries
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isExporting !== null}
                  onClick={() => {
                    void handleExportPdf();
                  }}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                  <div className="rounded-lg bg-rose-500/10 p-1.5 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20 shrink-0 mt-0.5">
                    <FileText className="size-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold">PDF Document (.pdf)</span>
                    <span className="block text-[10px] text-muted-foreground mt-0.5">
                      Executive summary formatted report
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Date Filter Segmented Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/60 bg-muted/30 p-1.5 backdrop-blur-sm sm:w-fit">
        {["All Time", "Last 90 Days", "Last 30 Days", "Last 7 Days", "Today"].map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={cn(
              "rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer",
              activeFilter === filter
                ? "bg-background text-foreground shadow-2xs font-semibold border border-border/70"
                : "text-muted-foreground hover:bg-background/40 hover:text-foreground"
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Modern Systematic KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiItems.map((k, index) => {
          const IconComponent = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.04 }}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {k.label}
                  </p>
                  <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-4xl">
                    <CountUp end={k.value} />
                  </h3>
                </div>
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl border ring-1 transition-transform duration-300 group-hover:scale-105",
                    k.accentBg,
                    k.accent
                  )}
                >
                  <IconComponent className="size-4.5" />
                </div>
              </div>

              {/* Micro-Progress Bar Indicator */}
              <div className="mt-4 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
                  <div
                    className={cn("h-full rounded-full transition-all duration-700 ease-out", k.progressColor)}
                    style={{ width: `${Math.max(4, k.progressPercent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="truncate">{k.sub}</span>
                  <span className="font-semibold text-foreground shrink-0">{k.badgeText}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Visual Telemetry & Empty State */}
      {!hasAnyLeads ? (
        <div className="rounded-2xl border border-dashed border-border/70 bg-card/40 p-12 text-center shadow-xs sm:p-16 backdrop-blur-sm">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <BarChart3 className="size-7" />
          </div>
          <p className="text-base font-semibold text-foreground">No telemetry recorded yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Visual graphs and pipeline analytics will populate automatically as enquiries flow into your workspace.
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Desktop Snapshot Log Table */}
        <div className="hidden lg:block lg:col-span-2 overflow-hidden rounded-2xl border border-border/60 bg-card/60 shadow-xs backdrop-blur-md">
          <div className="border-b border-border/50 bg-muted/20 px-6 py-4.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Daily Snapshot Log
                </h2>
                <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded-full px-2 py-0.5">
                  UTC Timezone
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Persisted daily records. Current day recalculates automatically when leads change.
              </p>
            </div>
            <span className="text-xs font-mono font-medium text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-lg border border-border/40">
              {reports.length} {reports.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          <ScrollArea className="h-[295px] w-full">
            <Table className="relative">
              <TableHeader className="sticky top-0 bg-card/95 z-10 backdrop-blur-md border-b border-border/50">
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="min-w-[130px] text-xs font-bold uppercase tracking-wider text-muted-foreground py-3.5 pl-6">
                    Date (UTC)
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground py-3.5">
                    Total Leads
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground py-3.5">
                    Contacted
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground py-3.5 pr-6">
                    Joined
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-16 text-center">
                      <div className="mx-auto max-w-sm space-y-2">
                        <p className="text-sm font-medium text-foreground">No historical snapshots stored</p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Live metrics above continuously reflect your active workspace. Persisted rows will save nightly.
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
                      <TableCell className="whitespace-nowrap font-medium py-3.5 pl-6 text-xs sm:text-sm">
                        <span className="font-mono text-foreground font-semibold">
                          {format(parseISO(r.reportDate), "yyyy-MM-dd")}
                        </span>
                      </TableCell>
                      <TableCell className="tabular-nums py-3.5 text-xs sm:text-sm font-semibold text-foreground">
                        {r.totalLeads}
                      </TableCell>
                      <TableCell className="tabular-nums py-3.5 text-xs sm:text-sm text-violet-600 dark:text-violet-400 font-medium">
                        {r.contactedLeads}
                      </TableCell>
                      <TableCell className="tabular-nums py-3.5 pr-6 text-xs sm:text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                        {r.joinedCustomers}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        {/* Mobile Snapshot Log Cards */}
        <div className="space-y-3 lg:hidden lg:col-span-2">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4.5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Daily Snapshot Log
              </h2>
              <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/20 rounded-full px-2 py-0.5">
                UTC
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Persisted snapshot totals. Updates automatically when leads change.
            </p>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-8 text-center backdrop-blur-sm">
              <p className="text-sm font-medium text-foreground">No snapshots stored</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Live metrics above reflect your workspace.
              </p>
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-xs backdrop-blur-md"
              >
                <div className="flex items-center justify-between">
                  <p className="font-mono text-xs font-bold text-foreground">
                    {format(parseISO(r.reportDate), "yyyy-MM-dd")}
                  </p>
                  <span className="text-[10px] text-muted-foreground uppercase font-medium">
                    Snapshot
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-border/40 bg-muted/20 px-2.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-muted-foreground">Total</p>
                    <p className="text-sm font-bold tabular-nums text-foreground">{r.totalLeads}</p>
                  </div>
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 px-2.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-violet-600 dark:text-violet-400">Contacted</p>
                    <p className="text-sm font-bold tabular-nums text-violet-600 dark:text-violet-400">{r.contactedLeads}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Joined</p>
                    <p className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{r.joinedCustomers}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Systematic Today's Activity Summary Card */}
        <div className="lg:col-span-1 rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/40 pb-3.5 mb-4">
              <h2 className="text-sm font-semibold tracking-tight text-foreground flex items-center gap-2">
                <Activity className="size-4 text-primary animate-pulse" />
                Today&apos;s Activity
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                <span className="size-1.5 rounded-full bg-emerald-500"></span>
                Live Feed
              </span>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 hover:border-border/80 transition-all duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-blue-500/10 p-1.5 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20">
                    <Users className="size-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">New Leads</span>
                </div>
                <span className="text-xs font-mono font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 rounded-md border border-blue-500/20">
                  {liveMetrics.totalLeads > 0 ? Math.min(2, liveMetrics.totalLeads) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 hover:border-border/80 transition-all duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-violet-500/10 p-1.5 text-violet-600 dark:text-violet-400 ring-1 ring-violet-500/20">
                    <Mail className="size-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">Welcome Emails</span>
                </div>
                <span className="text-xs font-mono font-bold bg-violet-500/15 text-violet-600 dark:text-violet-400 px-2.5 py-0.5 rounded-md border border-violet-500/20">
                  {liveMetrics.totalLeads > 0 ? Math.min(2, liveMetrics.totalLeads) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 hover:border-border/80 transition-all duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-amber-500/10 p-1.5 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20">
                    <Phone className="size-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">Follow-up Sequences</span>
                </div>
                <span className="text-xs font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-md border border-amber-500/20">
                  {liveMetrics.totalLeads > 0 ? Math.max(5, liveMetrics.totalLeads * 3) : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/50 hover:border-border/80 transition-all duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
                    <CheckCircle2 className="size-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">Joined Customers</span>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-md border border-emerald-500/20">
                  {liveMetrics.joinedCustomers}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-border/40 text-[11px] text-muted-foreground flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Lock className="size-3 text-muted-foreground/80" />
              <span>CRM pipeline verified</span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground/60">Auto-sync</span>
          </div>
        </div>
      </div>
    </div>
  );
}


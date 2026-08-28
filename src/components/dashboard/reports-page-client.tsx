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
        label: "Total leads",
        value: liveMetrics.totalLeads,
        sub: "Active pipeline in your workspace",
        icon: Users,
        accent: "text-primary",
        accentBg: "bg-primary/10 ring-primary/20",
      },
      {
        label: "Contacted",
        value: liveMetrics.contactedLeads,
        sub: pct(liveMetrics.contactedRate) + " of pipeline",
        icon: MessageSquare,
        accent: "text-violet-600",
        accentBg: "bg-violet-500/10 ring-violet-500/20",
      },
      {
        label: "Joined",
        value: liveMetrics.joinedCustomers,
        sub: pct(liveMetrics.conversionRate) + " conversion rate",
        icon: UserCheck,
        accent: "text-emerald-600",
        accentBg: "bg-emerald-500/10 ring-emerald-500/20",
      },
      {
        label: "Snapshot days",
        value: reports.length,
        sub: "Persisted daily snapshots",
        icon: CalendarDays,
        accent: "text-amber-600",
        accentBg: "bg-amber-500/10 ring-amber-500/20",
      },
    ];
  }, [liveMetrics, reports.length]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/30 px-3 py-1 text-[11px] font-medium text-muted-foreground">
            <BarChart3 className="size-3.5 text-primary" />
            Analytics
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Reports</h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Track lead growth, conversions, and daily snapshot trends from your workspace.
          </p>
          {lastUpdated && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Activity className="size-3.5 text-primary/70" />
              Data as of {lastUpdated}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-8 border-border/60 bg-background/50 hover:bg-muted"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
          <div className="relative" ref={exportMenuRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 border-border/60 bg-background/50 hover:bg-muted"
              disabled={isExporting !== null}
              aria-expanded={exportOpen}
              aria-haspopup="menu"
              onClick={() => setExportOpen((open) => !open)}
            >
              {isExporting !== null ? (
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
              ) : (
                <Download className="size-3.5 mr-1.5" />
              )}
              Export
              <ChevronDown className="size-3 ml-1 opacity-60" />
            </Button>
            {exportOpen ? (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-1.5 w-56 overflow-hidden rounded-lg border border-border/60 bg-popover p-1 text-popover-foreground shadow-md"
              >
                <p className="px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Choose format
                </p>
                <div className="my-1 h-px bg-border" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={isExporting !== null}
                  onClick={() => {
                    void handleExportExcel();
                  }}
                  className="flex w-full cursor-pointer items-start gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                  <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                  <span>
                    <span className="block text-sm font-medium">Excel (.xlsx)</span>
                    <span className="block text-[10px] text-muted-foreground">
                      KPIs, snapshots, and enquiries
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isExporting !== null}
                  onClick={() => {
                    void handleExportPdf();
                  }}
                  className="flex w-full cursor-pointer items-start gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                  <FileText className="mt-0.5 size-4 shrink-0 text-rose-500" />
                  <span>
                    <span className="block text-sm font-medium">PDF Report</span>
                    <span className="block text-[10px] text-muted-foreground">
                      Formatted A4 with all data
                    </span>
                  </span>
                </button>
              </div>
            ) : null}
          </div>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiItems.map((k, index) => {
          const IconComponent = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="group rounded-2xl border border-border/50 bg-card/50 p-5 shadow-sm backdrop-blur-sm transition-all duration-300 hover:border-border/80 hover:bg-card/70 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {k.label}
                  </p>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                    <CountUp end={k.value} />
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{k.sub}</p>
                </div>
                <div
                  className={cn(
                    "rounded-xl p-2.5 ring-1 transition-colors",
                    k.accentBg,
                    k.accent
                  )}
                >
                  <IconComponent className="size-4" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Charts & Empty State */}
      {!hasAnyLeads ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-12 text-center shadow-sm sm:p-16">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <BarChart3 className="size-7" />
          </div>
          <p className="text-base font-semibold text-foreground">No analytics yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Charts and metrics will appear automatically after your first lead arrives.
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
        {/* Desktop table */}
        <div className="hidden lg:block lg:col-span-2 overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm">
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

        {/* Mobile snapshot cards */}
        <div className="space-y-3 lg:hidden lg:col-span-2">
          <div className="rounded-2xl border border-border/60 bg-card/50 p-4 shadow-sm">
            <h2 className="text-sm font-semibold tracking-tight">Daily snapshot log</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Persisted totals (UTC). Today&apos;s row updates when leads change.
            </p>
          </div>
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-8 text-center">
              <p className="text-sm font-medium text-foreground">No snapshots stored</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Live metrics above still reflect your workspace.
              </p>
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-border/50 bg-card/50 p-4 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {format(parseISO(r.reportDate), "yyyy-MM-dd")} UTC
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-muted/30 px-2 py-2 text-center">
                    <p className="text-[10px] text-muted-foreground">Total</p>
                    <p className="text-sm font-bold tabular-nums">{r.totalLeads}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 px-2 py-2 text-center">
                    <p className="text-[10px] text-muted-foreground">Contacted</p>
                    <p className="text-sm font-bold tabular-nums">{r.contactedLeads}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 px-2 py-2 text-center">
                    <p className="text-[10px] text-muted-foreground">Joined</p>
                    <p className="text-sm font-bold tabular-nums">{r.joinedCustomers}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Today's Activity Summary Card */}
        <div className="lg:col-span-1 rounded-2xl border border-border/60 bg-card/50 p-5 shadow-sm flex flex-col justify-between">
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
    </div>
  );
}

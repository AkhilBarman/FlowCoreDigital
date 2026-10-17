"use client";

import { memo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp, Zap, BarChart2, Calendar, Flame, Gauge } from "lucide-react";

export type SnapshotTrendPoint = {
  label: string;
  total: number;
  contacted: number;
  joined: number;
};

export type NewLeadChartPoint = { label: string; count: number };

const customTooltipStyle = {
  borderRadius: 14,
  border: "1px solid color-mix(in oklab, var(--color-border) 70%, transparent)",
  backgroundColor: "color-mix(in oklab, var(--color-card) 96%, transparent)",
  backdropFilter: "blur(16px)",
  fontSize: 12,
  padding: "10px 14px",
  boxShadow: "0 10px 30px -5px rgba(0,0,0,0.12), 0 0 0 1px rgba(255,255,255,0.05)",
  color: "var(--color-foreground)",
} as const;

const chartMargin = { top: 14, right: 14, left: -16, bottom: 0 } as const;
const lineMargin = { top: 14, right: 14, left: -16, bottom: 0 } as const;

const tickStyle = {
  fontSize: 11,
  fill: "var(--color-muted-foreground)",
  fontFamily: "inherit",
} as const;

const EmptyChart = ({ message }: { message: string }) => (
  <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border/60 bg-muted/15 p-6 text-center">
    <div className="flex size-10 items-center justify-center rounded-xl bg-muted/40 text-muted-foreground/50">
      <BarChart2 className="size-5" />
    </div>
    <p className="max-w-[240px] text-xs text-muted-foreground">{message}</p>
  </div>
);

function ReportsChartsInner({
  snapshotTrend,
  newLeadChartData,
}: {
  snapshotTrend: SnapshotTrendPoint[];
  newLeadChartData: NewLeadChartPoint[];
}) {
  const hasSnapshot = snapshotTrend.length > 0;
  const hasNewLeads = newLeadChartData.length > 0;

  const totalNewLeads = newLeadChartData.reduce((sum, d) => sum + d.count, 0);
  const peakEntry = newLeadChartData.reduce(
    (max, d) => (d.count > max.count ? d : max),
    { label: "—", count: 0 },
  );
  const avgLeads =
    newLeadChartData.length > 0
      ? (totalNewLeads / newLeadChartData.length).toFixed(1)
      : "0";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pipeline Size Chart */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Lead Volume Over Time
                </h2>
                <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Cumulative
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Total pipeline leads recorded on each daily snapshot.
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary shadow-2xs">
              <TrendingUp className="size-4" />
            </div>
          </div>

          <div className="h-[240px] w-full min-w-0 sm:h-[260px]">
            {!hasSnapshot ? (
              <EmptyChart message="Snapshot series will appear after the first daily save." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={snapshotTrend} margin={chartMargin}>
                  <defs>
                    <linearGradient id="fillTotalSnap" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                      <stop offset="75%" stopColor="var(--color-primary)" stopOpacity={0.06} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    strokeOpacity={0.4}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    dy={8}
                    interval="preserveStartEnd"
                    minTickGap={20}
                  />
                  <YAxis
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={customTooltipStyle}
                    cursor={{ stroke: "var(--color-primary)", strokeWidth: 1.5, strokeDasharray: "4 4" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total leads"
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    fill="url(#fillTotalSnap)"
                    isAnimationActive={true}
                    animationDuration={800}
                    animationEasing="ease-out"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "var(--color-primary)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Outcomes Chart */}
        <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Outcomes Progression
                </h2>
                <span className="inline-flex items-center rounded-md bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                  Contacted vs Joined
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Progress from outreach to converted customer over snapshot days.
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400 shadow-2xs">
              <Zap className="size-4" />
            </div>
          </div>

          <div className="h-[240px] w-full min-w-0 sm:h-[260px]">
            {!hasSnapshot ? (
              <EmptyChart message="No multi-day snapshot history recorded yet." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshotTrend} margin={lineMargin}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    strokeOpacity={0.4}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    dy={8}
                    interval="preserveStartEnd"
                    minTickGap={20}
                  />
                  <YAxis
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={customTooltipStyle}
                    cursor={{ stroke: "var(--color-border)", strokeWidth: 1, strokeDasharray: "4 4" }}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: 11,
                      paddingTop: 14,
                      fontFamily: "inherit",
                    }}
                    iconType="circle"
                    iconSize={7}
                  />
                  <Line
                    type="monotone"
                    dataKey="contacted"
                    name="Contacted"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    isAnimationActive={true}
                    animationDuration={900}
                    animationEasing="ease-out"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#8b5cf6" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="joined"
                    name="Joined"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    isAnimationActive={true}
                    animationDuration={900}
                    animationEasing="ease-out"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#10b981" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* New Enquiries Breakdown */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Summary Stats Cards */}
        <div className="flex flex-col gap-3.5 lg:col-span-1">
          <div className="group rounded-2xl border border-border/60 bg-card/60 p-4.5 shadow-xs backdrop-blur-md transition-all duration-200 hover:border-border/90 hover:bg-card/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Peak Day
              </span>
              <Calendar className="size-3.5 text-muted-foreground/60" />
            </div>
            <div className="mt-2">
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {peakEntry.label}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Highest daily enquiries
              </p>
            </div>
          </div>

          <div className="group rounded-2xl border border-border/60 bg-card/60 p-4.5 shadow-xs backdrop-blur-md transition-all duration-200 hover:border-border/90 hover:bg-card/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Peak Volume
              </span>
              <Flame className="size-3.5 text-amber-500" />
            </div>
            <div className="mt-2">
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {peakEntry.count}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Most leads in one day
              </p>
            </div>
          </div>

          <div className="group rounded-2xl border border-border/60 bg-card/60 p-4.5 shadow-xs backdrop-blur-md transition-all duration-200 hover:border-border/90 hover:bg-card/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Daily Average
              </span>
              <Gauge className="size-3.5 text-sky-500" />
            </div>
            <div className="mt-2">
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {avgLeads}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Avg leads per day (90d)
              </p>
            </div>
          </div>
        </div>

        {/* Bar Chart Container */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  New Enquiries by Day
                </h2>
                <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  90-Day Window
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Based on lead creation timestamps (UTC).
              </p>
            </div>
          </div>
          <div className="h-[270px] w-full min-w-0 sm:h-[296px]">
            {!hasNewLeads ? (
              <EmptyChart message="No enquiry volume recorded in this window." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={newLeadChartData} margin={chartMargin}>
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.45} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    strokeOpacity={0.4}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    dy={8}
                    interval="preserveStartEnd"
                    minTickGap={10}
                  />
                  <YAxis
                    tick={tickStyle}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={customTooltipStyle}
                    cursor={{ fill: "color-mix(in oklab, var(--color-primary) 6%, transparent)" }}
                  />
                  <Bar
                    dataKey="count"
                    name="New leads"
                    fill="url(#barFill)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={22}
                    isAnimationActive={true}
                    animationDuration={700}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const ReportsCharts = memo(ReportsChartsInner);
ReportsCharts.displayName = "ReportsCharts";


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
import { TrendingUp, Zap, BarChart2 } from "lucide-react";

export type SnapshotTrendPoint = {
  label: string;
  total: number;
  contacted: number;
  joined: number;
};

export type NewLeadChartPoint = { label: string; count: number };

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid color-mix(in oklab, var(--color-border) 60%, transparent)",
  background: "color-mix(in oklab, var(--color-card) 95%, transparent)",
  backdropFilter: "blur(12px)",
  fontSize: 12,
  padding: "8px 12px",
  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
} as const;

const chartMargin = { top: 12, right: 12, left: -14, bottom: 0 } as const;
const lineMargin = { top: 12, right: 12, left: -10, bottom: 0 } as const;

const tickStyle = {
  fontSize: 11,
  fill: "var(--color-muted-foreground)",
  fontFamily: "inherit",
} as const;

const EmptyChart = ({ message }: { message: string }) => (
  <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/50 bg-muted/10">
    <BarChart2 className="size-8 text-muted-foreground/30" />
    <p className="text-xs text-muted-foreground/70">{message}</p>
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
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pipeline Size Chart */}
        <div className="rounded-2xl border border-border/50 bg-card/40 p-5 shadow-sm backdrop-blur-md">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Lead volume over time
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Total leads recorded on each snapshot day.
              </p>
            </div>
            <div className="rounded-lg bg-primary/10 p-1.5 text-primary ring-1 ring-primary/20 shrink-0">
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
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                      <stop offset="80%" stopColor="var(--color-primary)" stopOpacity={0.05} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/40"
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
                    contentStyle={tooltipStyle}
                    cursor={{ stroke: "var(--color-primary)", strokeWidth: 1, strokeDasharray: "4 4" }}
                  />
                  <Area
                    type="monotoneX"
                    dataKey="total"
                    name="Total leads"
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    fill="url(#fillTotalSnap)"
                    isAnimationActive={true}
                    animationDuration={800}
                    animationEasing="ease-out"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Outcomes Chart */}
        <div className="rounded-2xl border border-border/50 bg-card/40 p-5 shadow-sm backdrop-blur-md">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Outcomes over time
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Contacted vs joined — from persisted daily snapshots.
              </p>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-1.5 text-amber-500 ring-1 ring-amber-500/20 shrink-0">
              <Zap className="size-4" />
            </div>
          </div>

          <div className="h-[240px] w-full min-w-0 sm:h-[260px]">
            {!hasSnapshot ? (
              <EmptyChart message="No multi-day snapshot history yet." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshotTrend} margin={lineMargin}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/40"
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
                    contentStyle={tooltipStyle}
                    cursor={{ stroke: "var(--color-border)", strokeWidth: 1, strokeDasharray: "4 4" }}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: 11,
                      paddingTop: 12,
                      fontFamily: "inherit",
                      color: "var(--color-muted-foreground)",
                    }}
                    iconType="circle"
                    iconSize={8}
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
                    activeDot={{ r: 4, strokeWidth: 0, fill: "#8b5cf6" }}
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
                    activeDot={{ r: 4, strokeWidth: 0, fill: "#10b981" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* New Enquiries — full width with summary panel */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Summary Stats */}
        <div className="flex flex-col gap-3 lg:col-span-1">
          <div className="flex-1 rounded-2xl border border-border/50 bg-card/40 p-4 shadow-sm backdrop-blur-md flex flex-col justify-between min-h-[100px]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Peak Day
            </p>
            <div>
              <p className="text-lg font-bold text-foreground tabular-nums mt-1">
                {peakEntry.label}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Highest daily enquiries
              </p>
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-border/50 bg-card/40 p-4 shadow-sm backdrop-blur-md flex flex-col justify-between min-h-[100px]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Peak Volume
            </p>
            <div>
              <p className="text-lg font-bold text-foreground tabular-nums mt-1">
                {peakEntry.count}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Most leads in one day
              </p>
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-border/50 bg-card/40 p-4 shadow-sm backdrop-blur-md flex flex-col justify-between min-h-[100px]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Daily Average
            </p>
            <div>
              <p className="text-lg font-bold text-foreground tabular-nums mt-1">
                {avgLeads}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Avg leads per day (90d)
              </p>
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="rounded-2xl border border-border/50 bg-card/40 p-5 shadow-sm backdrop-blur-md lg:col-span-3">
          <div className="mb-4">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              New enquiries by day
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Based on lead created timestamps (UTC), last 90 days.
            </p>
          </div>
          <div className="h-[270px] w-full min-w-0 sm:h-[296px]">
            {!hasNewLeads ? (
              <EmptyChart message="No enquiry volume in this window." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={newLeadChartData} margin={chartMargin}>
                  <defs>
                    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.5} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/40"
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
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "color-mix(in oklab, var(--color-primary) 8%, transparent)" }}
                  />
                  <Bar
                    dataKey="count"
                    name="New leads"
                    fill="url(#barFill)"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={24}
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
    </>
  );
}

export const ReportsCharts = memo(ReportsChartsInner);
ReportsCharts.displayName = "ReportsCharts";

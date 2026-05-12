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

export type SnapshotTrendPoint = {
  label: string;
  total: number;
  appointments: number;
  joined: number;
  pending: number;
};

export type NewLeadChartPoint = { label: string; count: number };

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid color-mix(in oklab, var(--color-border) 80%, transparent)",
  background: "color-mix(in oklab, var(--color-card) 92%, transparent)",
  backdropFilter: "blur(8px)",
  fontSize: 12,
} as const;

const chartMargin = { top: 8, right: 8, left: -18, bottom: 0 } as const;
const lineMargin = { top: 8, right: 8, left: -12, bottom: 0 } as const;

function ReportsChartsInner({
  snapshotTrend,
  newLeadChartData,
}: {
  snapshotTrend: SnapshotTrendPoint[];
  newLeadChartData: NewLeadChartPoint[];
}) {
  const hasSnapshot = snapshotTrend.length > 0;
  const hasNewLeads = newLeadChartData.length > 0;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm backdrop-blur-md sm:p-5">
          <h2 className="text-sm font-semibold tracking-tight">Pipeline size (snapshots)</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Total leads recorded on each snapshot day.
          </p>
          <div className="mt-4 h-[240px] w-full min-w-0 sm:h-[260px]">
            {!hasSnapshot ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border/60 text-xs text-muted-foreground">
                Snapshot series will appear after the first daily save.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={snapshotTrend} margin={chartMargin}>
                  <defs>
                    <linearGradient id="fillTotalSnap" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total leads"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    fill="url(#fillTotalSnap)"
                    isAnimationActive={false}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm backdrop-blur-md sm:p-5">
          <h2 className="text-sm font-semibold tracking-tight">Outcomes & follow-ups</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            From persisted daily snapshots (left axis: totals, right: outcomes).
          </p>
          <div className="mt-4 h-[240px] w-full min-w-0 sm:h-[260px]">
            {!hasSnapshot ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border/60 text-xs text-muted-foreground">
                No multi-day snapshot history yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshotTrend} margin={lineMargin}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={34}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={34}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="pending"
                    name="Pending FU"
                    stroke="var(--color-muted-foreground)"
                    strokeWidth={2}
                    isAnimationActive={false}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="appointments"
                    name="Appointments"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    isAnimationActive={false}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="joined"
                    name="Joined"
                    stroke="#10b981"
                    strokeWidth={2}
                    isAnimationActive={false}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm backdrop-blur-md sm:p-5">
        <h2 className="text-sm font-semibold tracking-tight">New enquiries by day</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Based on lead created timestamps (UTC), last 90 days.
        </p>
        <div className="mt-4 h-[220px] w-full min-w-0 sm:h-[260px]">
          {!hasNewLeads ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border/60 text-xs text-muted-foreground">
              No enquiry volume in this window.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={newLeadChartData} margin={chartMargin}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 9, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={8}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="count"
                  name="New leads"
                  fill="var(--color-primary)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </>
  );
}

export const ReportsCharts = memo(ReportsChartsInner);
ReportsCharts.displayName = "ReportsCharts";

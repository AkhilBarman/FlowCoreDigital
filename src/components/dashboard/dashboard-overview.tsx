"use client";

import Link from "next/link";
import { ArrowRight, BarChart2, Users, UserCheck, MessageSquare, Inbox, Building2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DashboardStat = {
  label: string;
  value: number;
  hint: string;
};

const statIcons = [Users, Inbox, MessageSquare, UserCheck];
const statColors = [
  "text-primary bg-primary/10",
  "text-sky-600 bg-sky-500/10",
  "text-violet-600 bg-violet-500/10",
  "text-emerald-600 bg-emerald-500/10",
];

export function DashboardOverview({
  stats,
  orgName,
  businessType,
}: {
  stats: DashboardStat[];
  orgName?: string | null;
  businessType?: string | null;
}) {
  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Page heading */}
      <div className="animate-in fade-in duration-200 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
            <Building2 className="size-3.5" /> Workspace Overview
          </div>
          {businessType && (
            <span className="rounded-full bg-muted/80 border border-border/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {businessType.replace("_", " ")}
            </span>
          )}
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          {orgName || "Overview"}
        </h1>

        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Live snapshot of enquiries, automations, and customer outcomes.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid animate-in fade-in slide-in-from-bottom-2 gap-3 delay-75 duration-300 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = statIcons[i % statIcons.length];
          const colorClass = statColors[i % statColors.length];
          return (
            <div
              key={s.label}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border/90 hover:shadow-md"
            >
              {/* Ambient glow */}
              <div className="pointer-events-none absolute -right-4 -top-4 size-20 rounded-full bg-primary/[0.06] blur-2xl opacity-0 transition-opacity group-hover:opacity-100" />

              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {s.label}
                </p>
                <div className={cn("rounded-xl p-2 ring-1 ring-inset ring-border/40 shrink-0", colorClass)}>
                  <Icon className="size-4" />
                </div>
              </div>

              <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-foreground sm:text-4xl">
                {s.value.toLocaleString()}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {s.hint}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick action cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Lead Desk */}
        <div className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-border/60 bg-card p-6 shadow-sm duration-300 delay-100">
          <div className="flex items-start gap-4">
            <div className="shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
              <Inbox className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold tracking-tight">Lead desk</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Review enquiries, update pipeline status, and keep your follow-up queue accurate — everything from one view.
              </p>
              <Link
                href="/dashboard/leads"
                prefetch
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "mt-4 inline-flex gap-1.5 shadow-sm shadow-primary/10"
                )}
              >
                Open leads
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Performance */}
        <div className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-border/60 bg-card p-6 shadow-sm duration-300 delay-150">
          <div className="flex items-start gap-4">
            <div className="shrink-0 rounded-xl bg-muted p-3 text-foreground">
              <BarChart2 className="size-5 opacity-80" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold tracking-tight">Performance</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Daily snapshots help you spot trends early — contact rates, conversions, and follow-up load at a glance.
              </p>
              <Link
                href="/dashboard/reports"
                prefetch
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}
              >
                View reports
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

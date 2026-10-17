"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart2, Users, UserCheck, MessageSquare, Inbox, Building2, Sparkles, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DashboardStat = {
  label: string;
  value: number;
  hint: string;
};

const statIcons = [Users, Inbox, MessageSquare, UserCheck];
const statThemes = [
  {
    accent: "text-sky-600 dark:text-sky-400",
    accentBg: "bg-sky-500/10 ring-sky-500/20 border-sky-500/25",
    progressColor: "bg-sky-500",
  },
  {
    accent: "text-blue-600 dark:text-blue-400",
    accentBg: "bg-blue-500/10 ring-blue-500/20 border-blue-500/25",
    progressColor: "bg-blue-500",
  },
  {
    accent: "text-violet-600 dark:text-violet-400",
    accentBg: "bg-violet-500/10 ring-violet-500/20 border-violet-500/25",
    progressColor: "bg-violet-500",
  },
  {
    accent: "text-emerald-600 dark:text-emerald-400",
    accentBg: "bg-emerald-500/10 ring-emerald-500/20 border-emerald-500/25",
    progressColor: "bg-emerald-500",
  },
];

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

export function DashboardOverview({
  stats,
  orgName,
  businessType,
}: {
  stats: DashboardStat[];
  orgName?: string | null;
  businessType?: string | null;
}) {
  const maxStat = Math.max(...stats.map((s) => s.value), 1);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Systematic Header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
            </span>
            <Building2 className="size-3.5" />
            Workspace Overview
          </div>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          {orgName || "Overview"}
        </h1>

        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Live snapshot of enquiries, automations, and customer outcomes across your workspace.
        </p>
      </div>

      {/* Systematic Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = statIcons[i % statIcons.length];
          const theme = statThemes[i % statThemes.length];
          const percent = Math.min(100, Math.round((s.value / maxStat) * 100));

          return (
            <div
              key={s.label}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </p>
                  <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-4xl">
                    <CountUp end={s.value} />
                  </h3>
                </div>
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl border ring-1 transition-transform duration-300 group-hover:scale-105",
                    theme.accentBg,
                    theme.accent
                  )}
                >
                  <Icon className="size-4.5" />
                </div>
              </div>

              {/* Micro-Progress Bar Indicator */}
              <div className="mt-4 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
                  <div
                    className={cn("h-full rounded-full transition-all duration-700 ease-out", theme.progressColor)}
                    style={{ width: `${Math.max(4, s.value > 0 ? percent : 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="truncate">{s.hint}</span>
                  <span className="font-semibold text-foreground shrink-0">{s.value > 0 ? `${s.value} active` : "0"}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Systematic Quick Action Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Lead Desk */}
        <div className="group rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md flex flex-col justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-2xs">
              <Inbox className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-foreground">Lead Desk</h2>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  CRM Pipeline
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                Review enquiries, update pipeline stages, and keep automated outreach synchronized with customer conversations.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-border/40 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Direct customer pipeline</span>
            <Link
              href="/dashboard/leads"
              prefetch
              className={cn(
                buttonVariants({ size: "sm" }),
                "rounded-xl h-9 px-4 text-xs font-semibold shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
              )}
            >
              Open Leads
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Performance */}
        <div className="group rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md flex flex-col justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400 shadow-2xs">
              <TrendingUp className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-foreground">Performance & Reports</h2>
                <span className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                  Telemetry
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                Persisted daily snapshots, 90-day enquiry graphs, and contact-to-conversion progression analytics.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-border/40 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Live daily snapshots</span>
            <Link
              href="/dashboard/reports"
              prefetch
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-xl h-9 px-4 text-xs font-semibold border-border/70 bg-card/60 shadow-2xs backdrop-blur-sm hover:bg-muted/60 cursor-pointer inline-flex items-center gap-1.5"
              )}
            >
              View Reports
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


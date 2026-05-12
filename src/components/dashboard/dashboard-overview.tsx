"use client";

import Link from "next/link";
import { ArrowRight, BarChart2, LineChart } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DashboardStat = {
  label: string;
  value: number;
  hint: string;
};

export function DashboardOverview({ stats }: { stats: DashboardStat[] }) {
  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="animate-in fade-in duration-200">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Overview</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Live snapshot of enquiries, outcomes, and follow-up workload for your team.
        </p>
      </div>

      <div className="grid animate-in fade-in slide-in-from-bottom-1 gap-3 delay-75 duration-200 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/70 p-4 shadow-sm backdrop-blur-md transition-[transform,box-shadow,border-color] duration-150 will-change-transform hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-md sm:p-5"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/[0.07] blur-2xl transition-opacity group-hover:opacity-100" />
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {s.label}
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-foreground transition-opacity duration-150 sm:text-4xl">
              {s.value.toLocaleString()}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              {s.hint}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="animate-in fade-in slide-in-from-bottom-1 rounded-2xl border border-border/60 bg-card/60 p-6 shadow-sm backdrop-blur-md duration-200 delay-100">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
              <LineChart className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="text-base font-semibold tracking-tight">Lead desk</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Review enquiries, update outcomes, and keep your pipeline accurate—so
                your team always works from the latest picture.
              </p>
              <Link
                href="/dashboard/leads"
                prefetch
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "mt-3 inline-flex gap-1.5 shadow-sm shadow-primary/10",
                )}
              >
                Open leads
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-1 rounded-2xl border border-border/60 bg-card/60 p-6 shadow-sm backdrop-blur-md duration-200 delay-150">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-muted p-2.5 text-foreground ring-1 ring-border/60">
              <BarChart2 className="size-5 opacity-80" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="text-base font-semibold tracking-tight">Performance</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Daily snapshots help you spot trends early—bookings, wins, and follow-up
                load at a glance.
              </p>
              <Link
                href="/dashboard/reports"
                prefetch
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3")}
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

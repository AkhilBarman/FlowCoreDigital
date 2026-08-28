"use client";

import { useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Globe,
  Mail,
  Inbox,
  BellRing,
  Users,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type WorkflowStep = {
  icon: LucideIcon;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
  highlight?: boolean;
};

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    icon: Globe,
    label: "Visitor lands on your website",
    shortLabel: "Website visit",
    color: "text-sky-600",
    bg: "bg-sky-500/10 ring-sky-500/20",
  },
  {
    icon: Mail,
    label: "Submits an enquiry form",
    shortLabel: "Enquiry submitted",
    color: "text-violet-600",
    bg: "bg-violet-500/10 ring-violet-500/20",
  },
  {
    icon: Inbox,
    label: "FlowCore captures the lead instantly",
    shortLabel: "Lead captured",
    color: "text-primary",
    bg: "bg-primary/10 ring-primary/20",
    highlight: true,
  },
  {
    icon: Mail,
    label: "Welcome email sent automatically",
    shortLabel: "Welcome email",
    color: "text-emerald-600",
    bg: "bg-emerald-500/10 ring-emerald-500/20",
  },
  {
    icon: BellRing,
    label: "Automated follow-ups run on schedule",
    shortLabel: "Follow-ups",
    color: "text-amber-600",
    bg: "bg-amber-500/10 ring-amber-500/20",
  },
  {
    icon: Users,
    label: "Manage leads in your dashboard",
    shortLabel: "Dashboard",
    color: "text-blue-600",
    bg: "bg-blue-500/10 ring-blue-500/20",
  },
  {
    icon: BarChart3,
    label: "Lead moves toward becoming a customer",
    shortLabel: "Conversion",
    color: "text-primary",
    bg: "bg-primary/10 ring-primary/20",
  },
];

const STEP_DESCRIPTIONS = [
  "A potential customer discovers your business online and lands on your site.",
  "They fill in your contact or enquiry form — the moment that matters most.",
  "FlowCore receives the enquiry instantly and adds it to your pipeline.",
  "A professional welcome email goes out automatically from your Gmail account.",
  "Timed follow-up emails keep the conversation going without manual effort.",
  "Your team reviews, updates status, and manages every lead in one workspace.",
  "Track progress from first enquiry through to a booked, joined customer.",
];

function StepIcon({
  step,
  active,
  size = "md",
}: {
  step: WorkflowStep;
  active: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "lg" ? "size-14" : size === "md" ? "size-10" : "size-8";
  const iconSize = size === "lg" ? "size-7" : size === "md" ? "size-5" : "size-4";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-200",
        sizeClass,
        step.bg,
        active
          ? "ring-2 ring-primary/40 shadow-md shadow-primary/10 scale-105"
          : "opacity-70"
      )}
    >
      <step.icon className={cn(iconSize, step.color)} />
    </div>
  );
}

export function HowFlowCoreWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const stepCount = WORKFLOW_STEPS.length;
  const current = WORKFLOW_STEPS[activeStep];
  const progress = ((activeStep + 1) / stepCount) * 100;

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28"
      aria-label="How FlowCore Works"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Zap className="size-3.5 text-primary" /> How FlowCore Works
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          From enquiry to customer — automatically
        </h2>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Seven steps. Zero manual chasing. FlowCore handles the workflow so you can
          focus on delivering great service.
        </p>
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm sm:mt-12">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:divide-x lg:divide-border/50">
          {/* Clickable step list */}
          <div className="border-b border-border/50 p-3 sm:p-4 lg:border-b-0 lg:p-5">
            <p className="mb-2 px-2 text-[11px] font-medium text-muted-foreground">
              Select a step to learn more
            </p>
            <ol className="space-y-0.5" role="listbox" aria-label="Workflow steps">
              {WORKFLOW_STEPS.map((step, i) => {
                const isActive = i === activeStep;
                return (
                  <li key={step.label} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => setActiveStep(i)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors duration-200 sm:gap-3 sm:py-2.5",
                        "hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        isActive ? "bg-primary/5" : "opacity-60 hover:opacity-100"
                      )}
                    >
                      <StepIcon step={step} active={isActive} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-xs font-medium sm:text-sm",
                            isActive ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                            Step {i + 1}
                          </span>
                          <span className="mt-0.5 block">{step.shortLabel}</span>
                        </p>
                      </div>
                      {step.highlight && isActive && (
                        <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                          FlowCore
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Step detail panel */}
          <div className="relative flex min-h-[220px] flex-col justify-center p-4 sm:min-h-[260px] sm:p-6 lg:min-h-[300px] lg:p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "rounded-xl border p-4 sm:p-6",
                  current.highlight
                    ? "border-primary/25 bg-gradient-to-br from-primary/8 via-card to-card"
                    : "border-border/50 bg-background/60"
                )}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <StepIcon step={current} active size="lg" />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Step {activeStep + 1} of {stepCount}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                      {current.label}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {STEP_DESCRIPTIONS[activeStep]}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    />
                  </div>
                  <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                    {Math.round(progress)}%
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

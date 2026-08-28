"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import {
  motion,
  useScroll,
  useReducedMotion,
  useMotionValueEvent,
  AnimatePresence,
} from "framer-motion";
import {
  Zap,
  Globe,
  Mail,
  Inbox,
  BellRing,
  Users,
  BarChart3,
  CheckCircle2,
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

/** Matches landing-page header: sticky top-0, ~py-3 → use top-16 offset */
const STICKY_TOP_PX = 64;

/** Scroll distance (px) consumed per step while pinned — 6 gaps between 7 steps */
const SCROLL_PX_PER_STEP = 100;

const STEP_DESCRIPTIONS = [
  "A potential customer discovers your business online and lands on your site.",
  "They fill in your contact or enquiry form — the moment that matters most.",
  "FlowCore receives the enquiry instantly and adds it to your pipeline.",
  "A professional welcome email goes out automatically from your Gmail account.",
  "Timed follow-up emails keep the conversation going without manual effort.",
  "Your team reviews, updates status, and manages every lead in one workspace.",
  "Track progress from first enquiry through to a booked, joined customer.",
];

function progressToStep(progress: number, stepCount: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  // Stable bands: 0→step1 … 1→step7; round keeps step 7 visible at the end
  return Math.min(stepCount - 1, Math.round(clamped * (stepCount - 1)));
}

function usePinnedMetrics(stepCount: number) {
  const [metrics, setMetrics] = useState<{
    sectionHeight: number;
    pinnedHeight: number;
  } | null>(null);

  const measure = useCallback(() => {
    const pinnedHeight = Math.max(400, window.innerHeight - STICKY_TOP_PX);
    const runway = (stepCount - 1) * SCROLL_PX_PER_STEP;
    setMetrics({
      pinnedHeight,
      sectionHeight: pinnedHeight + runway,
    });
  }, [stepCount]);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return metrics;
}

function useIsLg() {
  const [isLg, setIsLg] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsLg(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isLg;
}

function SectionHeader() {
  return (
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
  );
}

function StepIcon({
  step,
  state,
  size = "md",
}: {
  step: WorkflowStep;
  state: "upcoming" | "active" | "completed";
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "lg" ? "size-14" : size === "md" ? "size-10" : "size-8";
  const iconSize = size === "lg" ? "size-7" : size === "md" ? "size-5" : "size-4";

  return (
    <div
      className={cn(
        "relative z-10 flex shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-300",
        sizeClass,
        step.bg,
        state === "active" && "ring-2 ring-primary/40 shadow-md shadow-primary/10 scale-105",
        state === "completed" && "opacity-90",
        state === "upcoming" && "opacity-45"
      )}
    >
      {state === "completed" ? (
        <CheckCircle2 className={cn(iconSize, "text-emerald-600")} />
      ) : (
        <step.icon className={cn(iconSize, step.color)} />
      )}
    </div>
  );
}

function WorkflowBox({
  activeStep,
  progress,
  prefersReducedMotion,
}: {
  activeStep: number;
  progress: number;
  prefersReducedMotion: boolean | null;
}) {
  const stepCount = WORKFLOW_STEPS.length;
  const current = WORKFLOW_STEPS[activeStep];

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm sm:mt-8">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:divide-x lg:divide-border/50">
        {/* Step list with contained progress track */}
        <div className="relative border-b border-border/50 p-3 sm:p-4 lg:border-b-0 lg:p-5">
          {/* Progress line: first icon center → last icon center only */}
          <div
            className="pointer-events-none absolute left-[1.65rem] w-px overflow-hidden sm:left-[1.85rem]"
            style={{ top: "1.75rem", bottom: "1.75rem" }}
            aria-hidden
          >
            <div className="absolute inset-0 bg-border/50" />
            <motion.div
              className="absolute left-0 top-0 w-full origin-top bg-gradient-to-b from-primary via-primary/70 to-primary/50"
              animate={{ height: `${progress}%` }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.25, ease: "easeOut" }
              }
            />
          </div>

          <ol className="relative space-y-0.5">
            {WORKFLOW_STEPS.map((step, i) => {
              const state =
                i < activeStep ? "completed" : i === activeStep ? "active" : "upcoming";
              return (
                <li
                  key={step.label}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors duration-300 sm:gap-3 sm:py-2",
                    state === "active" && "bg-primary/5",
                    state === "upcoming" && "opacity-50"
                  )}
                >
                  <StepIcon step={step} state={state} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-xs font-medium sm:text-sm",
                        state === "active" ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                        Step {i + 1}
                      </span>
                      <span className="mt-0.5 block">{step.shortLabel}</span>
                    </p>
                  </div>
                  {step.highlight && state === "active" && (
                    <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                      FlowCore
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Active step detail */}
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
                <StepIcon step={current} state="active" size="lg" />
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
  );
}

function DesktopScrollExperience({
  prefersReducedMotion,
}: {
  prefersReducedMotion: boolean | null;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stepCount = WORKFLOW_STEPS.length;
  const [activeStep, setActiveStep] = useState(0);
  const [progressPct, setProgressPct] = useState(
    ((0 + 1) / stepCount) * 100
  );

  const metrics = usePinnedMetrics(stepCount);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = progressToStep(v, stepCount);
    setActiveStep(idx);
    setProgressPct(((idx + 1) / stepCount) * 100);
  });

  if (prefersReducedMotion) {
    return (
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28"
      >
        <SectionHeader />
        <StaticTimeline />
      </section>
    );
  }

  // Before metrics measured, render a normal-height placeholder (no giant spacer)
  if (!metrics) {
    return (
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <SectionHeader />
        <div className="mx-auto mt-8 h-[420px] max-w-6xl animate-pulse rounded-2xl bg-muted/30" />
      </section>
    );
  }

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative"
      style={{ height: metrics.sectionHeight }}
      aria-label="How FlowCore Works — scroll through the pipeline"
    >
      {/*
        Outer section height = pinned viewport + (steps−1)×scrollPerStep
        Scroll runway while pinned ≈ (steps−1)×100px — not hundreds of vh
      */}
      <div
        className="sticky z-10 flex flex-col justify-center bg-background"
        style={{
          top: STICKY_TOP_PX,
          height: metrics.pinnedHeight,
        }}
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <SectionHeader />
          <WorkflowBox
            activeStep={activeStep}
            progress={progressPct}
            prefersReducedMotion={prefersReducedMotion}
          />
        </div>
      </div>
    </section>
  );
}

function MobileTimeline() {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const progress = ((activeStep + 1) / WORKFLOW_STEPS.length) * 100;

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((el, index) => {
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveStep(index);
        },
        { threshold: 0.5, rootMargin: "-10% 0px -30% 0px" }
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <SectionHeader />

      <div className="relative mx-auto mt-10 max-w-md">
        <div className="overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-1">
          <div className="relative p-3 sm:p-4">
            <div
              className="pointer-events-none absolute left-[1.65rem] w-px overflow-hidden sm:left-[1.85rem]"
              style={{ top: "1.5rem", bottom: "1.5rem" }}
              aria-hidden
            >
              <div className="absolute inset-0 bg-border/50" />
              <div
                className="absolute left-0 top-0 w-full bg-gradient-to-b from-primary to-primary/50 transition-[height] duration-400 ease-out"
                style={{ height: `${progress}%` }}
              />
            </div>

            <ol className="relative space-y-2 sm:space-y-3">
              {WORKFLOW_STEPS.map((step, i) => {
                const state =
                  i < activeStep
                    ? "completed"
                    : i === activeStep
                      ? "active"
                      : "upcoming";
                return (
                  <li
                    key={step.label}
                    ref={(el) => {
                      stepRefs.current[i] = el;
                    }}
                    className={cn(
                      "flex items-center gap-3.5 rounded-xl p-3 transition-all duration-300",
                      state === "active" &&
                        "border border-primary/20 bg-primary/5 shadow-sm",
                      state === "upcoming" && "opacity-55"
                    )}
                  >
                    <StepIcon step={step} state={state} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                        Step {i + 1}
                      </p>
                      <p
                        className={cn(
                          "text-sm font-medium",
                          state === "active"
                            ? "text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {step.label}
                      </p>
                    </div>
                    {step.highlight && state === "active" && (
                      <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        FlowCore
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function StaticTimeline() {
  return (
    <div className="mx-auto mt-10 max-w-md">
      <div className="overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-4">
        <ol className="space-y-4">
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.label} className="flex items-center gap-4">
              <StepIcon step={step} state="active" />
              <p className="text-sm font-medium text-foreground">{step.label}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function HowFlowCoreWorks() {
  const prefersReducedMotion = useReducedMotion();
  const isLg = useIsLg();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <SectionHeader />
        <div className="mx-auto mt-8 h-64 max-w-md animate-pulse rounded-2xl bg-muted/30" />
      </section>
    );
  }

  if (isLg) {
    return <DesktopScrollExperience prefersReducedMotion={prefersReducedMotion} />;
  }

  return <MobileTimeline />;
}

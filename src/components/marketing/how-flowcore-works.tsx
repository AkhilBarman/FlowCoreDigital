"use client";

import { useRef, useState, useEffect } from "react";
import {
  motion,
  useScroll,
  useReducedMotion,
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
    label: "Lead progresses toward becoming a customer",
    shortLabel: "Conversion",
    color: "text-primary",
    bg: "bg-primary/10 ring-primary/20",
  },
];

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

function DesktopScrollExperience({
  prefersReducedMotion,
}: {
  prefersReducedMotion: boolean | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stepCount = WORKFLOW_STEPS.length;
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    if (prefersReducedMotion) return;
    const unsubscribe = scrollYProgress.on("change", (v) => {
      const idx = Math.min(stepCount - 1, Math.floor(v * stepCount));
      setActiveStep(idx);
    });
    return unsubscribe;
  }, [scrollYProgress, stepCount, prefersReducedMotion]);

  const progress =
    prefersReducedMotion ? 100 : ((activeStep + 1) / stepCount) * 100;
  const current = WORKFLOW_STEPS[activeStep];

  if (prefersReducedMotion) {
    return (
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeader />
        <StaticTimeline />
      </section>
    );
  }

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative"
      style={{ height: `${stepCount * 80}vh` }}
      aria-label="How FlowCore Works — scroll through the pipeline"
    >
      <div className="sticky top-20 flex h-[calc(100vh-5rem)] items-center overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <SectionHeader />

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
            {/* Timeline rail */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 p-4 sm:p-5"
                aria-hidden
              >
                {/* Track — contained between first and last node */}
                <div className="absolute left-[2.05rem] top-9 bottom-9 w-px overflow-hidden sm:left-[2.3rem]">
                  <div className="absolute inset-0 bg-border/60" />
                  <motion.div
                    className="absolute left-0 top-0 w-full origin-top bg-gradient-to-b from-primary via-primary/70 to-primary/40"
                    style={{ height: `${progress}%` }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>

                <ol className="relative space-y-1">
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
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-300",
                          state === "active" && "bg-primary/5",
                          state === "upcoming" && "opacity-60"
                        )}
                      >
                        <StepIcon step={step} state={state} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "text-xs font-medium sm:text-sm",
                              state === "active"
                                ? "text-foreground"
                                : "text-muted-foreground"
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

              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Scroll to progress through the pipeline
              </p>
            </div>

            {/* Active step spotlight */}
            <div className="relative min-h-[280px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "rounded-2xl border p-6 sm:p-8 shadow-sm",
                    current.highlight
                      ? "border-primary/25 bg-gradient-to-br from-primary/8 via-card to-card shadow-primary/5"
                      : "border-border/60 bg-card/80"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <StepIcon step={current} state="active" size="lg" />
                    <div className="min-w-0 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Step {activeStep + 1} of {stepCount}
                      </p>
                      <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                        {current.label}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {activeStep === 0 &&
                          "A potential customer discovers your business online and lands on your site."}
                        {activeStep === 1 &&
                          "They fill in your contact or enquiry form — the moment that matters most."}
                        {activeStep === 2 &&
                          "FlowCore receives the enquiry instantly and adds it to your pipeline."}
                        {activeStep === 3 &&
                          "A professional welcome email goes out automatically from your Gmail account."}
                        {activeStep === 4 &&
                          "Timed follow-up emails keep the conversation going without manual effort."}
                        {activeStep === 5 &&
                          "Your team reviews, updates status, and manages every lead in one workspace."}
                        {activeStep === 6 &&
                          "Track progress from first enquiry through to a booked, joined customer."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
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
      </div>
    </section>
  );
}

function MobileTimeline() {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    stepRefs.current.forEach((el, index) => {
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveStep(index);
        },
        { threshold: 0.55, rootMargin: "-15% 0px -35% 0px" }
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const progress = ((activeStep + 1) / WORKFLOW_STEPS.length) * 100;

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28"
    >
      <SectionHeader />

      <div className="relative mx-auto mt-14 max-w-md">
        <div
          ref={trackRef}
          className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-1"
        >
          {/* Progress track — clipped to step column */}
          <div className="pointer-events-none absolute left-[1.65rem] top-6 bottom-6 w-px overflow-hidden sm:left-[1.85rem]">
            <div className="absolute inset-0 bg-border/50" />
            <div
              className="absolute left-0 top-0 w-full bg-gradient-to-b from-primary to-primary/50 transition-[height] duration-500 ease-out"
              style={{ height: `${progress}%` }}
            />
          </div>

          <ol className="relative space-y-3 p-3 sm:space-y-4 sm:p-4">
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
    </section>
  );
}

function StaticTimeline() {
  return (
    <div className="relative mx-auto mt-14 max-w-md">
      <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/30 p-4">
        <div className="absolute left-[2.05rem] top-8 bottom-8 w-px bg-border/50" />
        <ol className="relative space-y-4">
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
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeader />
        <div className="mx-auto mt-14 h-64 max-w-md animate-pulse rounded-2xl bg-muted/30" />
      </section>
    );
  }

  if (isLg) {
    return <DesktopScrollExperience prefersReducedMotion={prefersReducedMotion} />;
  }

  return <MobileTimeline />;
}

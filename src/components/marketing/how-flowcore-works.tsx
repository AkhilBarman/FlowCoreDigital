"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Globe,
  Mail,
  Inbox,
  BellRing,
  Users,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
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
    label: "Visitor submits your website enquiry form",
    shortLabel: "Enquiry Form",
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10 border-sky-500/20",
  },
  {
    icon: Inbox,
    label: "FlowCore captures and validates the lead",
    shortLabel: "Instant Intake",
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
    highlight: true,
  },
  {
    icon: Mail,
    label: "Welcome email dispatched from your domain",
    shortLabel: "Welcome Message",
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
  },
  {
    icon: BellRing,
    label: "Automated Day 1 and Day 3 follow-ups run",
    shortLabel: "Follow-up Cadence",
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-500/10 border-violet-500/20",
  },
  {
    icon: Users,
    label: "Team manages and updates the pipeline stage",
    shortLabel: "Pipeline Review",
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
  },
  {
    icon: Clock,
    label: "Smart auto-close halts automation after 24 hours",
    shortLabel: "24h Auto-Close",
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
  },
  {
    icon: BarChart3,
    label: "Conversion velocity recorded in daily reports",
    shortLabel: "Conversion Reports",
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
  },
];

const STEP_DESCRIPTIONS = [
  "Prospects discover your business online and submit an enquiry through your embedded website form or connected landing page.",
  "FlowCore ingests the lead immediately, sanitizes user inputs, and routes the record to your isolated organization workspace.",
  "An instant, personalized welcome email is dispatched directly from your authenticated Google Workspace, Microsoft 365, or SMTP inbox.",
  "Pre-configured, status-aware follow-up messages are automatically sent on Day 1 and Day 3 to maintain momentum.",
  "Your team reviews inquiries on the CRM board, changes pipeline stages with one click, and logs notes or calls.",
  "When a lead joins, automations halt immediately. Leads that do not convert within 24 hours post Follow-up #2 auto-close to keep the pipeline clean.",
  "Every status transition and conversion is logged in nightly audit snapshots, computing live close ratios and exportable datasets.",
];

const STEP_DURATION_MS = 5000;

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
    size === "lg" ? "size-12" : size === "md" ? "size-9" : "size-8";
  const iconSize = size === "lg" ? "size-6" : size === "md" ? "size-4.5" : "size-4";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl border transition-all duration-200",
        sizeClass,
        step.bg,
        active
          ? "border-primary/40 shadow-xs scale-[1.02]"
          : "opacity-75"
      )}
    >
      <step.icon className={cn(iconSize, step.color)} />
    </div>
  );
}

export function HowFlowCoreWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const prefersReducedMotion = useReducedMotion();
  const stepCount = WORKFLOW_STEPS.length;
  const current = WORKFLOW_STEPS[activeStep];
  const progress = ((activeStep + 1) / stepCount) * 100;
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleStepSelect = useCallback(
    (targetIndex: number) => {
      setDirection(targetIndex >= activeStep ? 1 : -1);
      setActiveStep(targetIndex);
    },
    [activeStep]
  );

  const handlePrev = useCallback(() => {
    setDirection(-1);
    setActiveStep((prev) => (prev - 1 + stepCount) % stepCount);
  }, [stepCount]);

  const handleNext = useCallback(() => {
    setDirection(1);
    setActiveStep((prev) => (prev + 1) % stepCount);
  }, [stepCount]);

  // Arrow key navigation
  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      handleStepSelect((index + 1) % stepCount);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      handleStepSelect((index - 1 + stepCount) % stepCount);
    }
  };

  // Auto-advance every 5 seconds; resets countdown whenever activeStep changes
  useEffect(() => {
    if (prefersReducedMotion) return;

    const timer = setInterval(() => {
      setDirection(1);
      setActiveStep((prev) => (prev + 1) % stepCount);
    }, STEP_DURATION_MS);

    return () => clearInterval(timer);
  }, [activeStep, stepCount, prefersReducedMotion]);

  // Smooth scroll active step into view when changed (auto-scrolling on mobile / smaller viewports)
  useEffect(() => {
    const activeEl = stepRefs.current[activeStep];
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [activeStep]);

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24"
      aria-label="How FlowCore Works"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
          Step-by-Step Architecture
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
          How FlowCore powers your operations
        </h2>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base leading-relaxed">
          From the initial website visitor to the confirmed customer, FlowCore automates every touchpoint with zero manual chase.
        </p>
      </div>

      <div className="mt-12 overflow-hidden rounded-2xl border border-border/70 bg-card/60 shadow-xs">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:divide-x lg:divide-border/60">
          {/* Step Selector List */}
          <div className="border-b border-border/60 p-3 sm:p-4 lg:border-b-0 lg:p-5">
            <p className="mb-2 px-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Lifecycle Steps
            </p>
            <div className="space-y-1" role="tablist" aria-orientation="vertical">
              {WORKFLOW_STEPS.map((step, i) => {
                const isActive = i === activeStep;
                return (
                  <button
                    key={step.label}
                    ref={(el) => {
                      stepRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`workflow-tab-${i}`}
                    aria-selected={isActive}
                    aria-controls={`workflow-panel-${i}`}
                    onClick={() => handleStepSelect(i)}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                    className={cn(
                      "group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors duration-150 sm:gap-3 cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                      isActive
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {/* Smooth spring sliding active pill */}
                    {isActive && (
                      <motion.div
                        layoutId="activeWorkflowStepPill"
                        className="absolute inset-0 rounded-xl bg-primary/10 border border-primary/25 shadow-2xs pointer-events-none"
                        transition={{
                          type: "spring",
                          stiffness: 350,
                          damping: 32,
                        }}
                      />
                    )}

                    {/* 5-second progress indicator bar on active step pill */}
                    {isActive && !prefersReducedMotion && (
                      <motion.div
                        key={`step-progress-bar-${activeStep}`}
                        className="absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full bg-primary/60 origin-left pointer-events-none"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: STEP_DURATION_MS / 1000,
                          ease: "linear",
                        }}
                      />
                    )}

                    <div className="relative z-10 flex w-full items-center gap-2.5 sm:gap-3">
                      <StepIcon step={step} active={isActive} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Step 0{i + 1}
                        </div>
                        <div className="text-xs font-semibold truncate text-foreground">
                          {step.shortLabel}
                        </div>
                      </div>
                      {step.highlight && (
                        <span className="shrink-0 rounded-md bg-primary/15 border border-primary/30 px-2 py-0.5 text-[10px] font-bold text-primary">
                          Core
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Step Showcase Panel */}
          <div className="flex flex-col justify-center p-5 sm:p-7">
            <div
              id={`workflow-panel-${activeStep}`}
              role="tabpanel"
              aria-labelledby={`workflow-tab-${activeStep}`}
              className="relative flex min-h-[220px] flex-col justify-between rounded-xl border border-border/70 bg-background/70 p-5 sm:p-6 shadow-2xs"
            >
              {/* Header with counter and Prev/Next buttons */}
              <div className="flex items-center justify-between pb-3 border-b border-border/40">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Step 0{activeStep + 1} of 0{stepCount}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous step"
                    title="Previous step"
                    className="flex size-7 items-center justify-center rounded-lg border border-border/70 bg-card text-muted-foreground transition hover:text-foreground hover:bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next step"
                    title="Next step"
                    className="flex size-7 items-center justify-center rounded-lg border border-border/70 bg-card text-muted-foreground transition hover:text-foreground hover:bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              {/* Panel Content */}
              <div className="relative py-4">
                <AnimatePresence mode="wait" custom={direction} initial={false}>
                  <motion.div
                    key={activeStep}
                    custom={direction}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, x: direction >= 0 ? 12 : -12 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    exit={
                      prefersReducedMotion
                        ? undefined
                        : { opacity: 0, x: direction >= 0 ? -12 : 12 }
                    }
                    transition={{ duration: 0.25, ease: "easeOut" }}
                  >
                    <div className="flex items-start gap-4">
                      <StepIcon step={current} active size="lg" />
                      <div className="min-w-0 flex-1 pt-0.5">
                        <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                          {current.label}
                        </h3>
                        <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {STEP_DESCRIPTIONS[activeStep]}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Bottom Progress Bar */}
              <div className="mt-3 flex items-center gap-3 pt-2 border-t border-border/30">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                  />
                </div>
                <span className="text-[11px] font-mono font-medium text-muted-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

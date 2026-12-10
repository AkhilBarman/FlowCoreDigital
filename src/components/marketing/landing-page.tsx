"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HowFlowCoreWorks } from "@/components/marketing/how-flowcore-works";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Globe,
  Inbox,
  Mail,
  Menu,
  Shield,
  Tag,
  Clock,
  Lock,
  Layers,
  FileSpreadsheet,
  FileText,
  X,
  Check,
} from "lucide-react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.05 * i, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const stagger = { show: { transition: { staggerChildren: 0.08 } } };

const navLinks = [
  { href: "#journey", label: "The Journey" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#features", label: "Capabilities" },
  { href: "#reporting", label: "Reports" },
  { href: "#faq", label: "FAQ" },
];

const capabilities = [
  {
    icon: Globe,
    title: "Instant Enquiry Ingestion",
    body: "Embed our zero-dependency JavaScript form snippet or connect third-party forms via webhook. Leads stream into your workspace with zero delay.",
  },
  {
    icon: Inbox,
    title: "Centralized Lead Desk",
    body: "Every prospect organized into an actionable pipeline. Search by name, email, or service, filter by stage, and manage custom form responses.",
  },
  {
    icon: Mail,
    title: "Verified In-Domain Dispatch",
    body: "Outbound emails originate directly from your authenticated Google Workspace, Microsoft 365, or business SMTP server — never an unverified shared relay.",
  },
  {
    icon: BellRing,
    title: "Automated Multi-Touch Cadence",
    body: "Instant welcome message dispatched on intake, followed by automated Day 1 and Day 3 follow-ups that halt the moment a client books or joins.",
  },
  {
    icon: Clock,
    title: "24-Hour Smart Auto-Close",
    body: "If a lead receives Follow-up #2 and does not convert within 24 hours, FlowCore automatically switches their tag to Closed to keep your pipeline clean.",
  },
  {
    icon: BarChart3,
    title: "Snapshot Reports & Exports",
    body: "Audit-grade nightly snapshots tracking total leads, contact velocity, and conversion ratios with one-click export to PDF and Excel.",
  },
];

const faqs = [
  {
    q: "What is FlowCore Digital?",
    a: "FlowCore Digital is the operational layer for service businesses. It bridges the critical gap between inbound website enquiries and booked customers by providing lead capture, pipeline management, automated email follow-ups, and conversion analytics in one unified platform.",
  },
  {
    q: "How does FlowCore send emails on my behalf?",
    a: "FlowCore connects directly to your verified email provider using OAuth 2.0 (Google Workspace or Microsoft Entra) or encrypted custom SMTP. Messages are dispatched directly through your own mailbox, ensuring optimal inbox placement and preserving your domain reputation.",
  },
  {
    q: "How difficult is it to embed on an existing website?",
    a: "It takes under two minutes. You copy a single `<script>` tag into your website's HTML, Webflow, WordPress, Squarespace, or custom React site. The form automatically renders with your custom services, questions, and brand theme.",
  },
  {
    q: "What happens when a lead converts or says they are not interested?",
    a: "When you update a lead's stage to Joined or Not Interested, FlowCore's sequence processor halts all pending automated emails immediately. Converted or declined prospects will never receive unwanted automated follow-ups.",
  },
  {
    q: "How is my customer and credential data protected?",
    a: "All integration passwords and OAuth refresh tokens are encrypted at rest using AES-256-GCM authenticated symmetric encryption. Multi-tenant database queries are strictly isolated by organization ID, and webhook endpoints are protected against Server-Side Request Forgery (SSRF).",
  },
  {
    q: "How do I access my business workspace?",
    a: "Each client workspace is provisioned with a secure tenant ID and linked to your authorized business email addresses. Sign in with your registered email to immediately access your organization's dashboard.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border/60 last:border-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-foreground transition-colors hover:text-primary cursor-pointer"
        aria-expanded={open}
      >
        <span>{q}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">
      {/* Subtle architectural background grid */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_100%_50%_at_50%_0%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_50%)]" />

      {/* ── Navigation ── */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-85">
            <FlowCoreLogo size="md" />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight text-foreground">FlowCore</div>
              <div className="text-[11px] font-medium text-muted-foreground">Digital Operations</div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
          </nav>

          {/* Desktop Action CTAs */}
          <div className="hidden items-center gap-2.5 sm:flex">
            {signedIn ? (
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "sm" }), "gap-1.5 font-semibold shadow-xs")}
              >
                Open Workspace <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-xs font-semibold")}
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-in"
                  className={cn(buttonVariants({ size: "sm" }), "text-xs font-semibold shadow-xs")}
                >
                  Access Workspace
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }), "sm:hidden")}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {/* Mobile menu drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border/40 bg-background/98 backdrop-blur-xl sm:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-3">
                {navLinks.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  >
                    {l.label}
                  </a>
                ))}
                <div className="mt-2 flex flex-col gap-2 border-t border-border/40 pt-3">
                  {signedIn ? (
                    <Link
                      href="/dashboard"
                      className={cn(buttonVariants({ size: "sm" }), "justify-center gap-1.5")}
                      onClick={() => setMobileOpen(false)}
                    >
                      Open Workspace <ArrowRight className="size-3.5" />
                    </Link>
                  ) : (
                    <Link
                      href="/sign-in"
                      className={cn(buttonVariants({ size: "sm" }), "justify-center")}
                      onClick={() => setMobileOpen(false)}
                    >
                      Sign in to Workspace
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* ── Section 1: Hero ── */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16 text-center">
          <motion.div
            className="mx-auto max-w-3xl"
            initial="hidden"
            animate="show"
            variants={stagger}
          >
            {/* Position Statement Badge */}
            <motion.div
              custom={0}
              variants={fadeUp}
              className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary"
            >
              <Layers className="size-3.5" />
              The operational layer for service businesses
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              custom={1}
              variants={fadeUp}
              className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl md:text-6xl sm:leading-[1.12]"
            >
              Capture every enquiry. Automate the follow-up. Close with confidence.
            </motion.h1>

            {/* Authentic Explanatory Prose */}
            <motion.p
              custom={2}
              variants={fadeUp}
              className="mx-auto mt-6 max-w-2xl text-pretty text-sm text-muted-foreground sm:text-base leading-relaxed"
            >
              FlowCore routes inbound website enquiries into an organized pipeline, triggers verified email follow-ups from your authenticated business inbox, and stops outreach the moment clients book or join.
            </motion.p>

            {/* Action CTAs */}
            <motion.div
              custom={3}
              variants={fadeUp}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              {signedIn ? (
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2 font-semibold shadow-sm w-full sm:w-auto")}
                >
                  Enter Workspace <ArrowRight className="size-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    className={cn(buttonVariants({ size: "lg" }), "gap-2 font-semibold shadow-sm w-full sm:w-auto")}
                  >
                    Sign In to Workspace <ArrowRight className="size-4" />
                  </Link>
                  <a
                    href="#journey"
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }), "font-semibold w-full sm:w-auto")}
                  >
                    Explore The Workflow
                  </a>
                </>
              )}
            </motion.div>
          </motion.div>

          {/* ── Authentic FlowCore Product Demonstration ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto mt-12 max-w-5xl text-left"
          >
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/90 shadow-xl backdrop-blur-md">
              {/* Browser / Shell Titlebar */}
              <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-border" />
                  <span className="size-2.5 rounded-full bg-border" />
                  <span className="size-2.5 rounded-full bg-border" />
                  <span className="ml-2 font-mono text-[11px] text-muted-foreground hidden sm:inline">
                    apex-performance.flowcore.digital/dashboard/leads
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Automation Active
                  </span>
                </div>
              </div>

              {/* CRM Lead Table & Cards Mockup */}
              <div className="p-4 sm:p-6 space-y-4">
                {/* Executive Glance Metrics */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Active Enquiries", value: "38", sub: "Pipeline Total" },
                    { label: "Contacted", value: "24", sub: "Stage 1 & 2 Sent" },
                    { label: "Joined Customers", value: "11", sub: "Converted" },
                    { label: "Avg. Velocity", value: "1.4d", sub: "First Touch" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-border/60 bg-background/60 p-3 sm:p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {s.label}
                      </p>
                      <p className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {s.value}
                      </p>
                      <p className="text-[11px] text-muted-foreground/80 mt-0.5">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Lead Cards Grid (True FlowCore Data Representation) */}
                <div className="grid gap-3.5 sm:grid-cols-3 pt-1">
                  {/* Card 1: New Lead */}
                  <div className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs border border-primary/20 shrink-0">
                            MR
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-foreground truncate">Marcus Reed</h4>
                            <p className="text-[11px] text-muted-foreground truncate">Website Intake Form</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                          New Enquiry
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 text-foreground font-medium">
                          <Tag className="size-3 text-primary shrink-0" />
                          <span className="truncate">Performance Assessment</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail className="size-3 text-muted-foreground/70 shrink-0" />
                          <span className="truncate">marcus.r@example.com</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Day 1 Sequence Scheduled</span>
                      <span className="font-semibold text-foreground">Stage 0</span>
                    </div>
                  </div>

                  {/* Card 2: Contacted / Follow-up 1 Sent */}
                  <div className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs border border-primary/20 shrink-0">
                            SL
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-foreground truncate">Sophia Lin</h4>
                            <p className="text-[11px] text-muted-foreground truncate">Google Referral Form</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300 shrink-0">
                          Contacted
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 text-foreground font-medium">
                          <Tag className="size-3 text-primary shrink-0" />
                          <span className="truncate">Semi-Private Coaching</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail className="size-3 text-muted-foreground/70 shrink-0" />
                          <span className="truncate">sophia.lin@example.com</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Follow-up #1 Sent · Day 3 Pending</span>
                      <span className="font-semibold text-foreground">Stage 1</span>
                    </div>
                  </div>

                  {/* Card 3: Joined Customer */}
                  <div className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 font-bold text-xs border border-emerald-500/20 shrink-0">
                            DK
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-foreground truncate">David Keller</h4>
                            <p className="text-[11px] text-muted-foreground truncate">Website Intake Form</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                          Joined Member
                        </span>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 text-foreground font-medium">
                          <Tag className="size-3 text-emerald-600 shrink-0" />
                          <span className="truncate">Quarterly Membership</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="size-3 text-emerald-600 shrink-0" />
                          <span className="truncate">Outreach Safely Concluded</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Automation Safely Halted</span>
                      <span className="font-semibold text-emerald-600">Won</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ── Section 2: Trust & Architecture Invariants ── */}
        <section className="border-y border-border/50 bg-muted/20 py-5">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Shield className="size-3.5 text-primary" /> OAuth 2.0 In-Domain Sending
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="size-3.5 text-primary" /> AES-256-GCM Encrypted Credentials
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="size-3.5 text-primary" /> Multi-Tenant Workspace Isolation
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-primary" /> 24-Hour Smart Auto-Close Cadence
              </span>
              <span className="flex items-center gap-1.5">
                <BarChart3 className="size-3.5 text-primary" /> Audit-Grade Daily Snapshots
              </span>
            </div>
          </div>
        </section>

        {/* ── Section 3: The 4-Stage Operational Journey ── */}
        <section id="journey" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
              The Service Business Lifecycle
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              The 4-stage operational journey
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base leading-relaxed">
              Every prospective client moves through a structured, automated funnel designed to maximize conversion velocity without manual chasing.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Enquiry Capture",
                body: "Leads submit your embedded website form or connect via webhook. Data is validated, sanitized, and isolated by organization.",
                tag: "Intake",
              },
              {
                step: "02",
                title: "Lead Management",
                body: "Prospective clients appear on your interactive CRM board with contact details, custom notes, and pipeline status tags.",
                tag: "Pipeline",
              },
              {
                step: "03",
                title: "Automated Follow-Up",
                body: "An instant welcome email is dispatched, followed by automated Day 1 and Day 3 follow-ups sent from your authenticated domain.",
                tag: "Outreach",
              },
              {
                step: "04",
                title: "Customer Conversion",
                body: "When you mark a lead as Joined, further outreach halts immediately. Unresponsive leads automatically close after 24 hours.",
                tag: "Outcome",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-border/70 bg-card p-6 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xl font-extrabold text-primary/40">
                    {s.step}
                  </span>
                  <span className="rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {s.tag}
                  </span>
                </div>
                <h3 className="text-base font-bold text-foreground tracking-tight">{s.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Section 4: How It Works Interactive Walkthrough ── */}
        <HowFlowCoreWorks />
        <div className="mx-auto max-w-6xl px-4 pb-10 text-center sm:px-6">
          <Link href="/automated-lead-follow-up" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
            See how automated lead follow-up works
          </Link>
        </div>

        {/* ── Section 5: Core Capabilities Grid ── */}
        <section id="features" className="border-t border-border/50 bg-muted/15 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                Engineered for Reliability
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                Built specifically for service businesses
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base leading-relaxed">
                No complex enterprise bloat. Just the exact operational tools required to manage enquiries and convert customers.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {capabilities.map((c) => (
                <div
                  key={c.title}
                  className="rounded-2xl border border-border/70 bg-card p-6 shadow-2xs space-y-3 transition-colors hover:border-primary/30"
                >
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                    <c.icon className="size-5" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                    {c.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                    {c.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Section 6: Reporting & Conversion Analytics ── */}
        <section id="reporting" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
                Performance Telemetry
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                Audit-grade reports and conversion visibility
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed sm:text-base">
                Track your actual contact rate, conversion velocity, and historical snapshot trends over 90 days. Export clean datasets for accounting and management review.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="size-4 text-emerald-600 shrink-0" />
                  <span>Nightly automated cron aggregation per workspace</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-4 text-emerald-600 shrink-0" />
                  <span>Real-time conversion ratio calculations</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-4 text-emerald-600 shrink-0" />
                  <span>One-click export to formatted Excel (.xlsx) and PDF</span>
                </li>
              </ul>
            </div>

            {/* Reports Mockup Container */}
            <div className="lg:col-span-7 rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <h3 className="text-sm font-bold text-foreground">Pipeline Telemetry Overview</h3>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                    <FileSpreadsheet className="size-3 text-emerald-600" /> Excel
                  </span>
                  <span className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                    <FileText className="size-3 text-rose-600" /> PDF
                  </span>
                </div>
              </div>

              {/* KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Total Leads", val: "38", color: "text-foreground" },
                  { label: "Contacted", val: "24", color: "text-violet-600" },
                  { label: "Joined", val: "11", color: "text-emerald-600" },
                  { label: "Conversion", val: "28.9%", color: "text-primary" },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl border border-border/50 bg-muted/20 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {k.label}
                    </p>
                    <p className={cn("mt-1 text-xl font-bold tracking-tight tabular-nums", k.color)}>
                      {k.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Mini Snapshot Table */}
              <div className="overflow-x-auto rounded-xl border border-border/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-[10px] font-bold uppercase text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Total Leads</th>
                      <th className="px-3 py-2">Contacted</th>
                      <th className="px-3 py-2">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30 font-medium">
                    <tr>
                      <td className="px-3 py-2 text-muted-foreground font-mono">Oct 23, 2026</td>
                      <td className="px-3 py-2">38</td>
                      <td className="px-3 py-2 text-violet-600">24</td>
                      <td className="px-3 py-2 text-emerald-600">11</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 text-muted-foreground font-mono">Oct 22, 2026</td>
                      <td className="px-3 py-2">35</td>
                      <td className="px-3 py-2 text-violet-600">22</td>
                      <td className="px-3 py-2 text-emerald-600">9</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 text-muted-foreground font-mono">Oct 21, 2026</td>
                      <td className="px-3 py-2">31</td>
                      <td className="px-3 py-2 text-violet-600">19</td>
                      <td className="px-3 py-2 text-emerald-600">8</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ── Section 7: FAQ ── */}
        <section id="faq" className="border-t border-border/50 bg-muted/15 py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                Frequently asked questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Technical, operational, and architectural answers for business operators.
              </p>
            </div>

            <div className="mt-10 rounded-2xl border border-border/70 bg-card px-5 sm:px-8 shadow-2xs divide-y divide-border/50">
              {faqs.map((f) => (
                <FaqItem key={f.q} q={f.q} a={f.a} />
              ))}
            </div>
          </div>
        </section>

        {/* ── Section 8: Final Enterprise Callout ── */}
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 text-center">
          <div className="rounded-2xl border border-border/80 bg-card p-8 sm:p-12 shadow-sm space-y-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
              Ready to streamline your client operations?
            </h2>
            <p className="mx-auto max-w-xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Connect your domain, configure your custom pipeline stages, and automate follow-ups for every prospective client.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              {signedIn ? (
                <Link
                  href="/dashboard"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2 font-semibold shadow-xs w-full sm:w-auto")}
                >
                  Enter Workspace <ArrowRight className="size-4" />
                </Link>
              ) : (
                <Link
                  href="/sign-in"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2 font-semibold shadow-xs w-full sm:w-auto")}
                >
                  Sign In to Workspace <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/50 bg-background py-8 px-4 sm:px-6 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <FlowCoreLogo size="sm" />
            <span className="font-semibold text-foreground">FlowCore Digital</span>
          </Link>

          <div className="flex items-center gap-4 text-xs">
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <span>•</span>
            <a href="mailto:akhil@flowcoredigital.tech" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </div>

          <p>© {new Date().getFullYear()} FlowCore Digital. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

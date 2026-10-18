"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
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
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
  Shield,
  Tag,
} from "lucide-react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.07 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const stagger = { show: { transition: { staggerChildren: 0.09 } } };

const navLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

const features = [
  {
    icon: Globe,
    title: "Instant Lead Capture",
    body: "Route website enquiries directly into your pipeline using our plug-and-play form embed or webhooks.",
  },
  {
    icon: Inbox,
    title: "Unified Lead Desk",
    body: "Every prospect organized in one searchable inbox. Prioritize hot inquiries and take action in seconds.",
  },
  {
    icon: Mail,
    title: "Direct Welcome Dispatch",
    body: "Send instant personal confirmations from your authenticated Google, Microsoft, or SMTP business email.",
  },
  {
    icon: BellRing,
    title: "Automated Follow-Up Cadence",
    body: "Deliver timely multi-touch follow-ups that automatically stop the moment a client books or joins.",
  },
  {
    icon: Tag,
    title: "Custom Pipeline Stages",
    body: "Tailor your pipeline stages to match your exact sales process and trigger status-aware automations.",
  },
  {
    icon: BarChart3,
    title: "Conversion Intelligence",
    body: "Track contact velocity, close rates, and outreach volume with automated daily and monthly reports.",
  },
];

const faqs = [
  {
    q: "What is FlowCore?",
    a: "FlowCore is an inbound revenue engine built specifically for service businesses. It captures prospective clients from your website, triggers instant personalized email outreach, and tracks every lead to conversion.",
  },
  {
    q: "How does FlowCore capture leads from my website?",
    a: "You can embed our lightweight enquiry widget with one line of script or connect your existing forms via webhook. Leads stream directly into your dashboard with zero latency.",
  },
  {
    q: "Do I need to rebuild or change my website?",
    a: "Not at all. FlowCore works on any website platform including WordPress, Webflow, Squarespace, Shopify, or custom React and HTML builds.",
  },
  {
    q: "Will emails come from my own business domain?",
    a: "Yes. FlowCore connects directly to your Google Workspace, Microsoft 365, or custom SMTP inbox. All emails arrive from your verified domain address, maintaining trust and high deliverability.",
  },
  {
    q: "How do automated follow-up sequences run?",
    a: "When a lead arrives, FlowCore dispatches a welcome email immediately, followed by scheduled day 1 and day 3 touchpoints. When you advance the lead status to Joined or Won, further outreach halts instantly.",
  },
  {
    q: "Who gets the most value from FlowCore?",
    a: "Service organizations relying on high-intent inbound inquiries, including fitness studios, wellness clinics, consultancies, specialized academies, and high-ticket trade professionals.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border/60 last:border-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-medium text-foreground transition-colors hover:text-primary"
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
            transition={{ duration: 0.25, ease: "easeInOut" }}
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_70%_at_50%_-20%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(800px_circle_at_80%_10%,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_50%)]" />
        {!prefersReducedMotion && (
          <>
            <motion.div
              className="absolute -left-40 top-1/4 size-[500px] rounded-full bg-primary/[0.05] blur-3xl"
              animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
              transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute -right-32 bottom-1/4 size-[450px] rounded-full bg-primary/[0.04] blur-3xl"
              animate={{ x: [0, -24, 0], y: [0, 24, 0] }}
              transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
            />
          </>
        )}
      </div>

      {/* ── Navigation ── */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-85">
            <FlowCoreLogo size="md" />
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-foreground">FlowCore</div>
              <div className="text-[11px] text-muted-foreground">Lead Intelligence</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden items-center gap-2 md:flex">
            {signedIn ? (
              <Link href="/dashboard" className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}>
                Dashboard <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/sign-in" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  Sign in
                </Link>
                <Link href="/sign-up" className={cn(buttonVariants({ size: "sm" }), "shadow-sm shadow-primary/20")}>
                  Get started
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }), "md:hidden")}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border/40 bg-background/95 backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-3">
                {navLinks.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  >
                    {l.label}
                  </a>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-border/40 pt-3">
                  {signedIn ? (
                    <Link
                      href="/dashboard"
                      className={cn(buttonVariants({ size: "sm" }), "justify-center gap-1.5")}
                      onClick={() => setMobileOpen(false)}
                    >
                      Dashboard <ArrowRight className="size-3.5" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/sign-up"
                        className={cn(buttonVariants({ size: "sm" }), "justify-center")}
                        onClick={() => setMobileOpen(false)}
                      >
                        Get started free
                      </Link>
                      <Link
                        href="/sign-in"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "justify-center")}
                        onClick={() => setMobileOpen(false)}
                      >
                        Sign in
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      <main>
        {/* ── Hero ── */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 md:pt-28">
          <motion.div
            className="mx-auto max-w-3xl text-center"
            initial="hidden"
            animate="show"
            variants={stagger}
          >
            <motion.div
              custom={0}
              variants={fadeUp}
              className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm"
            >
              <Sparkles className="size-3.5 text-primary" />
              Built for service businesses that live on enquiries
            </motion.div>

            <motion.h1
              custom={1}
              variants={fadeUp}
              className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl md:leading-[1.08]"
            >
              Turn every enquiry into a{" "}
              <span className="relative inline-block">
                <span className="relative z-10 text-primary">booked customer.</span>
                <span className="absolute inset-x-0 bottom-0.5 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
              </span>
            </motion.h1>

            <motion.p
              custom={2}
              variants={fadeUp}
              className="mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg leading-relaxed"
            >
              Capture incoming web leads instantly, dispatch verified personal outreach, and track conversions through an intuitive sales pipeline built for service businesses.
            </motion.p>

            <motion.div
              custom={3}
              variants={fadeUp}
              className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              {signedIn ? (
                <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-md shadow-primary/20")}>
                  Go to workspace <ArrowRight className="size-4" />
                </Link>
              ) : (
                <>
                  <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "w-full gap-2 shadow-md shadow-primary/20 sm:w-auto")}>
                    Start free <ArrowRight className="size-4" />
                  </Link>
                  <Link href="/sign-in" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}>
                    Sign in
                  </Link>
                </>
              )}
            </motion.div>
          </motion.div>

          {/* Hero product mockup */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
            className="relative mx-auto mt-16 max-w-5xl transition-shadow duration-300 hover:shadow-2xl hover:shadow-primary/8"
          >
            {/* Outer glow frame */}
            <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 to-card/50 p-1.5 shadow-2xl shadow-primary/6 backdrop-blur-md sm:rounded-3xl sm:p-2">
              <div className="overflow-hidden rounded-xl border border-border/40 bg-background sm:rounded-2xl">
                {/* Mock dashboard header */}
                <div className="flex items-center gap-3 border-b border-border/50 bg-muted/30 px-4 py-3">
                  <div className="flex gap-1.5">
                    <span className="size-3 rounded-full bg-border/80" />
                    <span className="size-3 rounded-full bg-border/80" />
                    <span className="size-3 rounded-full bg-border/80" />
                  </div>
                  <div className="flex-1 rounded-md bg-muted/50 py-1.5 px-3 text-[11px] text-muted-foreground font-mono">
                    app.flowcore.digital/dashboard/leads
                  </div>
                </div>

                {/* Mock content */}
                <div className="p-4 sm:p-6">
                  {/* Stats row */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: "Total Leads", value: "142", color: "text-primary" },
                      { label: "New (7 days)", value: "24", color: "text-sky-600" },
                      { label: "Contacted", value: "89", color: "text-violet-600" },
                      { label: "Joined", value: "37", color: "text-emerald-600" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-border/60 bg-card p-3">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">{s.label}</p>
                        <p className={cn("mt-1 text-2xl font-bold tabular-nums", s.color)}>{s.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Mock lead cards */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {[
                      { name: "Sarah Mitchell", service: "Personal Training", status: "New Lead", statusClass: "bg-sky-500/15 text-sky-700" },
                      { name: "James O'Brien", service: "Nutrition Coaching", status: "Contacted", statusClass: "bg-violet-500/15 text-violet-700" },
                      { name: "Priya Sharma", service: "Group Classes", status: "Joined", statusClass: "bg-emerald-500/15 text-emerald-700" },
                    ].map((lead) => (
                      <div key={lead.name} className="rounded-xl border border-border/60 bg-card p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-primary">{lead.name[0]}</span>
                          </div>
                          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", lead.statusClass)}>
                            {lead.status}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm font-semibold text-foreground">{lead.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{lead.service}</p>
                        <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60"
                            style={{ width: lead.status === "Joined" ? "100%" : lead.status === "Contacted" ? "60%" : "20%" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ── Trust strip ── */}
        <section className="border-y border-border/40 bg-muted/20 py-6">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-muted-foreground">
              {[
                { icon: Shield, text: "OAuth 2.0 secured" },
                { icon: Zap, text: "Instant lead capture" },
                { icon: Mail, text: "Email integration" },
                { icon: BellRing, text: "Automated follow-ups" },
                { icon: BarChart3, text: "Live analytics" },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-1.5">
                  <item.icon className="size-3.5 text-primary" />
                  {item.text}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works (scroll-driven) ── */}
        <HowFlowCoreWorks />

        {/* ── Features ── */}
        <section id="features" className="border-t border-border/40 bg-muted/15 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5 }}
              className="mx-auto max-w-2xl text-center"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground">
                <Settings className="size-3.5 text-primary" /> Features
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Everything you need to run a tighter pipeline
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Less manual chasing. More conversations that convert.
              </p>
            </motion.div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07, duration: 0.45 }}
                  whileHover={{ y: -3, transition: { duration: 0.2 } }}
                  className="group rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-shadow hover:border-primary/25 hover:shadow-md hover:shadow-primary/5"
                >
                  <div className="mb-4 inline-flex rounded-xl bg-muted/80 p-2.5 text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                    <f.icon className="size-5" />
                  </div>
                  <h3 className="text-sm font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Product showcase ── */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55 }}
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground">
                <BarChart3 className="size-3.5 text-primary" /> Built for clarity
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Total pipeline visibility without the clutter
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Every inbound inquiry arrives in a focused workspace with contact details, activity timelines, and live conversion analytics.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Card-based lead management with search & filters",
                  "One-click status updates with automatic automation control",
                  "Complete enquiry and follow-up timeline per lead",
                  "Daily snapshot reports with conversion trends",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                {signedIn ? (
                  <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "gap-2")}>
                    Open your workspace <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-md shadow-primary/15")}>
                    Get started free <ArrowRight className="size-4" />
                  </Link>
                )}
              </div>
            </motion.div>

            {/* Reports mockup */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="rounded-2xl border border-border/60 bg-card p-5 shadow-lg shadow-primary/5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Reports overview</h3>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                  Live
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Total Leads", value: "142", icon: Users, color: "text-primary", bg: "bg-primary/10" },
                  { label: "Contacted", value: "89", icon: Mail, color: "text-violet-600", bg: "bg-violet-500/10" },
                  { label: "Joined", value: "37", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-500/10" },
                  { label: "Conversion", value: "26%", icon: BarChart3, color: "text-amber-600", bg: "bg-amber-500/10" },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-border/50 bg-background/60 p-3.5">
                    <div className={cn("mb-2 inline-flex rounded-lg p-2", m.bg)}>
                      <m.icon className={cn("size-4", m.color)} />
                    </div>
                    <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{m.label}</p>
                    <p className="mt-0.5 text-2xl font-bold tabular-nums text-foreground">{m.value}</p>
                  </div>
                ))}
              </div>
              {/* Mini chart bars */}
              <div className="mt-4 rounded-xl border border-border/40 bg-background/60 p-4">
                <p className="mb-3 text-[11px] font-medium text-muted-foreground">New leads in the last 7 days</p>
                <div className="flex items-end gap-1.5 h-16">
                  {[3, 7, 5, 12, 8, 15, 10].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-primary/20 transition-all"
                      style={{ height: `${(h / 15) * 100}%` }}
                    />
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between text-[9px] text-muted-foreground/60">
                  {["M", "T", "W", "T", "F", "S", "S"].map((d) => (
                    <span key={d} className="flex-1 text-center">{d}</span>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="border-t border-border/40 bg-muted/15 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5 }}
              className="mx-auto max-w-2xl text-center"
            >
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Frequently asked questions</h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Everything you need to know before getting started.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mx-auto mt-10 max-w-2xl rounded-2xl border border-border/60 bg-card px-6 shadow-sm"
            >
              {faqs.map((faq) => (
                <FaqItem key={faq.q} q={faq.q} a={faq.a} />
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.55 }}
            className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card p-8 text-center shadow-xl shadow-primary/8 sm:p-14"
          >
            {/* Background orb */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="size-[400px] rounded-full bg-primary/[0.06] blur-3xl" />
            </div>

            <div className="relative">
              <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
                <Zap className="size-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Ready to scale your client bookings?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
                Set up in under five minutes. Keep your existing website and let FlowCore automate your inbound follow-ups.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {signedIn ? (
                  <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-lg shadow-primary/20")}>
                    Open your workspace <ArrowRight className="size-4" />
                  </Link>
                ) : (
                  <>
                    <Link href="/sign-up" className={cn(buttonVariants({ size: "lg" }), "w-full gap-2 shadow-lg shadow-primary/20 sm:w-auto")}>
                      Create your workspace free <ArrowRight className="size-4" />
                    </Link>
                    <Link href="/sign-in" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}>
                      I already have an account
                    </Link>
                  </>
                )}
              </div>
              <p className="mt-5 text-xs text-muted-foreground">
                No credit card required · Set up in minutes
              </p>
            </div>
          </motion.div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/50 bg-muted/20 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <FlowCoreLogo size="sm" />
            <div className="leading-tight">
              <div className="text-sm font-semibold text-foreground">FlowCore</div>
              <div className="text-[11px] text-muted-foreground">Lead Intelligence</div>
            </div>
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-muted-foreground">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-foreground transition-colors">
                {l.label}
              </a>
            ))}
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
          </div>

          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} FlowCore Digital. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

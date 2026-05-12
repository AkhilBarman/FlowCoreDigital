"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Inbox,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.06 * i, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const stagger = {
  show: { transition: { staggerChildren: 0.08 } },
};

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-30%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(900px_circle_at_100%_0%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent_45%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(700px_circle_at_0%_100%,color-mix(in_oklab,var(--muted-foreground)_8%,transparent),transparent_50%)]" />
        <motion.div
          className="absolute -left-32 top-1/3 size-[520px] rounded-full bg-primary/[0.06] blur-3xl"
          animate={{ x: [0, 24, 0], y: [0, -16, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-24 bottom-0 size-[480px] rounded-full bg-primary/[0.05] blur-3xl"
          animate={{ x: [0, -20, 0], y: [0, 20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50 border-b border-border/50 bg-background/75 px-4 py-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 sm:px-6"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 transition-opacity hover:opacity-90">
            <FlowCoreLogo size="md" />
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-foreground">
                FlowCore Digital
              </div>
              <div className="text-xs text-muted-foreground">Lead intelligence</div>
            </div>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            {signedIn ? (
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
              >
                Dashboard
                <ArrowRight className="size-3.5 opacity-80" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                >
                  Sign in
                </Link>
                <Link href="/sign-up" className={buttonVariants({ size: "sm" })}>
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </motion.header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16 md:pt-20">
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
            className="text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl md:text-6xl md:leading-[1.05]"
          >
            Turn every enquiry into a booked customer.
          </motion.h1>
          <motion.p
            custom={2}
            variants={fadeUp}
            className="mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg md:text-xl"
          >
            FlowCore Digital captures leads the moment they arrive, runs thoughtful
            follow-ups on your behalf, and keeps your pipeline visible—so nothing slips
            through the cracks.
          </motion.p>
          <motion.div
            custom={3}
            variants={fadeUp}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            {signedIn ? (
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ size: "lg" }), "inline-flex gap-2")}
              >
                Go to workspace
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-up"
                  className={cn(buttonVariants({ size: "lg" }), "inline-flex gap-2")}
                >
                  Start free
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/sign-in"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full sm:w-auto",
                  )}
                >
                  Sign in
                </Link>
              </>
            )}
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/90 to-card/40 p-1 shadow-2xl shadow-primary/5 backdrop-blur-md sm:rounded-3xl sm:p-2">
            <div className="overflow-hidden rounded-[calc(var(--radius-xl)-2px)] border border-border/50 bg-background/80 sm:rounded-[calc(var(--radius-xl)+4px)]">
              <div className="grid divide-y divide-border/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  {
                    icon: Inbox,
                    title: "Never lose a lead",
                    body: "Every enquiry lands in one place—organized, searchable, and ready for your team.",
                  },
                  {
                    icon: BellRing,
                    title: "Follow-ups on autopilot",
                    body: "Stay top-of-mind with timely nudges that stop the moment someone books or joins.",
                  },
                  {
                    icon: BarChart3,
                    title: "Clarity you can act on",
                    body: "See conversion trends and workload at a glance—no spreadsheets required.",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.08 * i, duration: 0.4 }}
                    className="p-6 sm:p-8"
                  >
                    <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
                      <item.icon className="size-5" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-tight">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5 }}
          className="mx-auto mt-20 max-w-5xl"
        >
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Everything you need to run a tighter pipeline
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Less manual chasing. More conversations that convert. FlowCore keeps your
              front office calm and your customers impressed.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Zap,
                title: "Operational simplicity",
                body: "One workspace for your team—clear ownership, fewer handoffs, faster responses.",
              },
              {
                icon: Shield,
                title: "Enterprise-grade trust",
                body: "Security and reliability designed for businesses that cannot afford downtime or mistakes.",
              },
              {
                icon: Sparkles,
                title: "Smarter communication",
                body: "Thoughtful automation that feels personal—so prospects feel looked after, not spammed.",
              },
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.06 * i, duration: 0.45 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="group rounded-2xl border border-border/70 bg-card/70 p-6 shadow-sm backdrop-blur-sm transition-shadow hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="mb-4 inline-flex rounded-xl bg-muted/80 p-2 text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                  <card.icon className="size-5" />
                </div>
                <h3 className="text-sm font-semibold">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {card.body}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto mt-24 max-w-4xl rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-8 text-center shadow-xl shadow-primary/10 backdrop-blur-sm sm:p-12"
        >
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Ready to grow without the chaos?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Join teams who want a calmer inbox, happier customers, and a pipeline that
            practically manages itself.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {signedIn ? (
              <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
                Open your workspace
              </Link>
            ) : (
              <>
                <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                  Create your workspace
                </Link>
                <Link
                  href="/sign-in"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  I already have an account
                </Link>
              </>
            )}
          </div>
        </motion.section>
      </main>

      <footer className="border-t border-border/60 bg-muted/20 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <div className="flex items-center gap-2">
            <FlowCoreLogo size="sm" />
            <span>© {new Date().getFullYear()} FlowCore Digital</span>
          </div>
          <p className="max-w-md sm:text-right">
            Lead management and automation for modern service businesses.
          </p>
        </div>
      </footer>
    </div>
  );
}

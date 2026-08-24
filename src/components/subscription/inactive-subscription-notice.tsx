"use client";

import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { AlertTriangle, ArrowLeft, LogOut, Mail, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shown when a client's organization subscription is SUSPENDED or access is
 * otherwise blocked. Does NOT expose internal IDs, subscription fields,
 * or server errors.
 */
export function InactiveSubscriptionNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg">
        {/* Card */}
        <div
          className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-2xl backdrop-blur-xl"
          style={{
            boxShadow:
              "0 0 0 1px rgba(255,255,255,0.04) inset, 0 20px 60px rgba(0,0,0,0.4)",
          }}
        >
          {/* Ambient glow accent */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full blur-3xl"
            style={{ background: "rgba(234, 179, 8, 0.12)" }}
          />

          <div className="relative flex flex-col items-center px-8 py-12 text-center sm:px-12">
            {/* Icon badge */}
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-yellow-500/30 bg-yellow-500/10 text-yellow-400 shadow-lg">
              <AlertTriangle className="h-8 w-8" />
            </div>

            {/* Heading */}
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Subscription Inactive
            </h1>

            {/* Subtext */}
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Your FlowCore subscription is currently inactive. Your
              organization still exists and&nbsp;
              <span className="font-medium text-foreground">
                your data is safe.
              </span>
            </p>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Please contact FlowCore support to reactivate your account and
              restore full access.
            </p>

            {/* Divider */}
            <div className="my-8 h-px w-full bg-border/50" />

            {/* Data-safe assurance */}
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-border/40 bg-muted/30 px-4 py-3 text-left">
              <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                All your leads, reports, and organization settings are fully
                preserved. Nothing has been deleted.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex w-full flex-col gap-3">
              <a
                id="contact-support-btn"
                href="mailto:support@flowcoredigital.com?subject=Account%20Reactivation%20Request"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-6 py-3 text-sm font-medium text-yellow-300 transition-all duration-200 hover:border-yellow-400/50 hover:bg-yellow-500/20 hover:text-yellow-200 focus:outline-none focus:ring-2 focus:ring-yellow-500/40"
              >
                <Mail className="h-4 w-4" />
                Contact Support
              </a>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "w-full gap-2 border-border/60 bg-background/50",
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to landing page
              </Link>
            </div>

            {/* Footer note */}
            <p className="mt-5 text-xs text-muted-foreground/70">
              FlowCore Digital &middot; Subscription Support
            </p>

            <SignOutButton signOutOptions={{ redirectUrl: "/" }}>
              <button
                type="button"
                className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out from this account
              </button>
            </SignOutButton>
          </div>
        </div>
      </div>
    </div>
  );
}

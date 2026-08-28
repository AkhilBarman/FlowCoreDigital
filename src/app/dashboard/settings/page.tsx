import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Mail, CheckCircle2, AlertTriangle, ShieldCheck, LogOut, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WebsiteIntegration } from "./website-integration";
import { ClientSubscriptionCard } from "./client-subscription-card";

export const dynamic = "force-dynamic";

type SettingsPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

function StatusMessage({ success, error }: { success?: string; error?: string }) {
  if (!success && !error) return null;

  const isSuccess = Boolean(success);
  const title = isSuccess ? "Success" : "Error";
  let message = "";

  if (success === "gmail_connected") {
    message = "Gmail account successfully integrated! FlowCore can now send automated emails on your behalf.";
  } else if (success === "gmail_disconnected") {
    message = "Gmail integration disconnected successfully. Automated emails will fall back to system defaults.";
  } else if (success) {
    message = "Action completed successfully.";
  }

  if (error === "state_mismatch") {
    message = "Security validation failed (CSRF check mismatch). Please try again.";
  } else if (error === "google_oauth_denied") {
    message = "Access request was denied. Google OAuth authorization is required to send emails.";
  } else if (error === "missing_refresh_token") {
    message = "Offline access was not granted. Please ensure you check the boxes to grant permissions during Google authorization.";
  } else if (error === "token_exchange_failed") {
    message = "Failed to exchange authorization code with Google. Please verify your connection and try again.";
  } else if (error === "disconnect_failed") {
    message = "Failed to fully disconnect the integration. Please try again.";
  } else if (error) {
    message = "An unexpected error occurred. Please try again.";
  }

  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-top-1 duration-200 rounded-2xl border p-4 text-sm shadow-sm backdrop-blur-md flex items-start gap-3",
        isSuccess
          ? "border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-600 dark:text-emerald-400"
          : "border-destructive/20 bg-destructive/[0.08] text-destructive"
      )}
    >
      {isSuccess ? (
        <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />
      ) : (
        <AlertTriangle className="size-5 shrink-0 text-destructive" />
      )}
      <div className="flex-1">
        <p className="font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-muted-foreground leading-relaxed">{message}</p>
      </div>
    </div>
  );
}

async function SettingsContent({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const [{ success, error }, user] = await Promise.all([searchParams, syncAppUser()]);

  if (!user) {
    redirect("/sign-in");
  }

  if (!user.organizationId) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 p-6 sm:p-8 text-center shadow-sm backdrop-blur-md w-full">
        <p className="text-sm font-medium text-foreground">Settings unlock after onboarding</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Once your account is linked to an active workspace organization, you will be able to configure integrations here.
        </p>
      </div>
    );
  }

  // Fetch integration and organization slug concurrently to maximize performance
  const [integration, org] = await Promise.all([
    prisma.emailIntegration.findUnique({
      where: { organizationId: user.organizationId },
      select: {
        id: true,
        email: true,
        provider: true,
        updatedAt: true,
      },
    }),
    prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        businessType: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionStartedAt: true,
        subscriptionExpiresAt: true,
        paymentDueAt: true,
        pastDueSince: true,
        suspendedAt: true,
      },
    }),
  ]);

  const businessTypeLabel =
    org?.businessType === "Gym"
      ? "Gym"
      : org?.businessType === "Fitness_Studio"
        ? "Fitness Studio"
        : "General";

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-full">
      <StatusMessage success={success} error={error} />

      {/* Organization */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm w-full min-w-0">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Organization
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Your workspace identity and business profile.
                </p>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Organization name
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-foreground break-words">
                    {org.name}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Business type
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">
                    {businessTypeLabel}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Organization slug
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-foreground break-all">{org.slug}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {org && <ClientSubscriptionCard organization={org} />}

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8 w-full max-w-full">
        {/* Email Integration */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm w-full min-w-0">
          <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 w-full">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
              <Mail className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-4 w-full">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  Email Integration
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Connect Gmail to send welcome emails and automated follow-ups from your business address.
                </p>
              </div>

              {integration ? (
                // Connected State
                <div className="space-y-4 pt-2 w-full">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.02] p-4 space-y-4 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-2">
                        <span className="relative flex size-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                          Active Connection
                        </span>
                      </div>
                      {integration.updatedAt && (
                        <span className="text-xs text-muted-foreground">
                          Linked: {new Date(integration.updatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 w-full min-w-0">
                      {/* Google Icon SVG */}
                      <div className="rounded-lg border border-border/60 bg-background p-2.5 shrink-0">
                        <svg className="size-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-muted-foreground">Sending Emails As</div>
                        <div className="text-sm font-medium text-foreground break-all select-all" title={integration.email}>
                          {integration.email}
                        </div>
                      </div>
                    </div>

                    <form action="/api/oauth/google/disconnect" method="POST" className="pt-2 w-full">
                      <Button
                        type="submit"
                        variant="destructive"
                        size="sm"
                        className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all active:translate-y-px"
                        aria-label="Disconnect Gmail Account"
                      >
                        <LogOut className="size-3.5" />
                        Disconnect Gmail
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                // Disconnected State
                <div className="space-y-4 pt-2 w-full">
                  <div className="rounded-xl border border-dashed border-border/80 bg-muted/10 p-4 sm:p-6 flex flex-col items-center text-center space-y-3 w-full">
                    <div className="rounded-full bg-muted p-3 text-muted-foreground ring-1 ring-border/60">
                      <svg className="size-6 opacity-75" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                      </svg>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">No Gmail connected</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {"Connect your organization's Google account to authorize FlowCore to send automated follow-up emails directly."}
                      </p>
                    </div>
                  </div>

                  <Link href="/api/oauth/google/connect" prefetch={false} className="block w-full">
                    <Button
                      type="button"
                      className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10 transition-all active:translate-y-px"
                      aria-label="Connect Gmail Account"
                    >
                      <svg className="size-4 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor"/>
                      </svg>
                      Connect Gmail
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm w-full min-w-0">
          <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 w-full">
            <div className="rounded-xl bg-muted p-2.5 text-foreground ring-1 ring-border/60 shrink-0">
              <ShieldCheck className="size-5 opacity-80" />
            </div>
            <div className="min-w-0 flex-1 space-y-4 w-full">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-foreground">Security</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  How FlowCore safeguards your Google credentials and integrates securely.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 pt-2 w-full">
                {/* Security Feature 1 */}
                <div className="rounded-xl border border-border/50 bg-muted/20 p-3 sm:p-3.5 space-y-1 transition-colors hover:bg-muted/30 w-full">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="size-4 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">OAuth 2.0 Authentication</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Authorized using industry-standard OAuth 2.0. FlowCore never sees or stores your Google password.
                  </p>
                </div>

                {/* Security Feature 2 */}
                <div className="rounded-xl border border-border/50 bg-muted/20 p-3 sm:p-3.5 space-y-1 transition-colors hover:bg-muted/30 w-full">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">Secure Token Storage</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Credentials are encrypted and stored server-side only. Tokens are never exposed to the frontend browser.
                  </p>
                </div>

                {/* Security Feature 3 */}
                <div className="rounded-xl border border-border/50 bg-muted/20 p-3 sm:p-3.5 space-y-1 transition-colors hover:bg-muted/30 w-full">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">Automatic Token Refresh</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Access tokens rotate automatically in the background using the secure refresh flow without interrupting service.
                  </p>
                </div>

                {/* Security Feature 4 */}
                <div className="rounded-xl border border-border/50 bg-muted/20 p-3 sm:p-3.5 space-y-1 transition-colors hover:bg-muted/30 w-full">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">Least Privilege Gmail Scope</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    We only request the `gmail.send` permission. We can never read, view, list, or delete your emails.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Website Integration — full width */}
        <div className="lg:col-span-2 rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm w-full min-w-0">
          <WebsiteIntegration slug={org?.slug ?? null} />
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <div className="space-y-8 sm:space-y-10 w-full max-w-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Manage your organization, email integration, website connection, and subscription.
        </p>
      </div>

      <Suspense fallback={<DashboardLoadingView />}>
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

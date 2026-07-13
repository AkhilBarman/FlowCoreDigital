import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Mail, CheckCircle2, AlertTriangle, ShieldCheck, LogOut } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

type SettingsPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

function SettingsHeader() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        Manage your workspace integrations, email delivery configurations, and connection credentials.
      </p>
    </div>
  );
}

function StatusMessage({ success, error }: { success?: string; error?: string }) {
  if (success) {
    let message = "Action completed successfully.";
    if (success === "gmail_connected") {
      message = "Gmail account successfully integrated! FlowCore can now send automated emails on your behalf.";
    } else if (success === "gmail_disconnected") {
      message = "Gmail integration disconnected successfully. Automated emails will fall back to system defaults.";
    }

    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] p-4 text-sm text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />
        <div>
          <p className="font-semibold">Success</p>
          <p className="mt-0.5 text-muted-foreground">{message}</p>
        </div>
      </div>
    );
  }

  if (error) {
    let message = "An unexpected error occurred. Please try again.";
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
    }

    return (
      <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.08] p-4 text-sm text-destructive">
        <AlertTriangle className="size-5 shrink-0 text-destructive" />
        <div>
          <p className="font-semibold">Error</p>
          <p className="mt-0.5 text-muted-foreground">{message}</p>
        </div>
      </div>
    );
  }

  return null;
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
      <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center shadow-sm backdrop-blur-md">
        <p className="text-sm font-medium text-foreground">Settings unlock after onboarding</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Once your account is linked to an active workspace organization, you will be able to configure integrations here.
        </p>
      </div>
    );
  }

  // Fetch only the non-sensitive fields from the database to ensure tokens never touch the client layer
  const integration = await prisma.emailIntegration.findUnique({
    where: { organizationId: user.organizationId },
    select: {
      id: true,
      email: true,
      provider: true,
      updatedAt: true,
    },
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      <StatusMessage success={success} error={error} />

      <div className="grid gap-6 md:grid-cols-2">
        {/* Gmail Integration Card */}
        <Card className="overflow-hidden border-border/60 bg-card/70 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-red-500/10 p-1.5 text-red-500 dark:bg-red-500/20">
                <Mail className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Gmail Integration</CardTitle>
                <CardDescription>Send automated emails via your Google account</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              By connecting your Gmail account, FlowCore can send automated lead follow-up emails,
              client onboarding, and notifications directly from your personalized email address.
            </p>

            {integration ? (
              <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex size-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Connected
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Last active: {new Date(integration.updatedAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">Authenticated Account</div>
                  <div className="text-sm font-medium text-foreground truncate">
                    {integration.email}
                  </div>
                </div>

                <form action="/api/oauth/google/disconnect" method="POST" className="pt-2">
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <LogOut className="size-4" />
                    Disconnect Gmail
                  </Button>
                </form>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-400 flex gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-amber-500" />
                  <span>
                    No email sender connected. FlowCore will fall back to system default senders.
                    Connecting your domain increases email deliverability.
                  </span>
                </div>

                <Link href="/api/oauth/google/connect" prefetch={false}>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full flex items-center justify-center gap-2 cursor-pointer border-border hover:bg-muted text-foreground transition-all shadow-sm"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                    </svg>
                    Connect Gmail Account
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security & Multi-Tenant Architecture card */}
        <Card className="overflow-hidden border-border/60 bg-card/70 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-primary/10 p-1.5 text-primary">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Security & Privacy</CardTitle>
                <CardDescription>How FlowCore safeguards your credentials</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="mt-0.5 rounded-full bg-emerald-500/10 p-1 text-emerald-500">
                  <CheckCircle2 className="size-3" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Least Privilege Scopes</p>
                  <p className="text-xs">FlowCore only requests the `gmail.send` scope. We can never read, search, or delete your emails.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <div className="mt-0.5 rounded-full bg-emerald-500/10 p-1 text-emerald-500">
                  <CheckCircle2 className="size-3" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Isolated Tokens</p>
                  <p className="text-xs">All API tokens are saved server-side only and never sent to your browser, protecting against XSS leaks.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <div className="mt-0.5 rounded-full bg-emerald-500/10 p-1 text-emerald-500">
                  <CheckCircle2 className="size-3" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Cryptographic CSRF Verification</p>
                  <p className="text-xs">OAuth connection flows are secured using high-entropy state cookies to prevent request forgery.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <div className="space-y-6 sm:space-y-8">
      <SettingsHeader />
      <Suspense fallback={<DashboardLoadingView />}>
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

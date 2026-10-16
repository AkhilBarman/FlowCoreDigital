import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Mail, CheckCircle2, AlertTriangle, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import { cn } from "@/lib/utils";
import { WebsiteIntegration } from "./website-integration";
import { ClientSubscriptionCard } from "./client-subscription-card";
import { EmailIntegrationManager } from "./email-integration-manager";
import { StatusLabelsManager } from "./status-labels-manager";
import { EmailTemplatesManager } from "./email-templates-manager";
import { resolveAllStatusLabels, parseCustomStatusLabels } from "@/lib/custom-labels";
import { buildAIPrompt } from "@/lib/template-service";
import { TemplateType } from "@prisma/client";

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
  } else if (success === "microsoft_connected") {
    message = "Microsoft account successfully linked! Send a test email below to verify outgoing delivery before activating automations.";
  } else if (success === "microsoft_disconnected") {
    message = "Microsoft integration disconnected successfully.";
  } else if (success === "smtp_connected") {
    message = "Business email account successfully verified and integrated! FlowCore can now send automated emails on your behalf.";
  } else if (success === "smtp_disconnected") {
    message = "Email integration disconnected successfully.";
  } else if (success) {
    message = "Action completed successfully.";
  }

  if (error === "state_mismatch") {
    message = "Security validation failed (CSRF check mismatch). Please try again.";
  } else if (error === "google_oauth_denied") {
    message = "Access request was denied. Google OAuth authorization is required to send emails.";
  } else if (error === "microsoft_oauth_cancelled") {
    message = "Microsoft authorization was cancelled. Your previous integration settings remain unchanged.";
  } else if (error === "microsoft_oauth_denied") {
    message = "Microsoft authorization request was denied. Mail sending permission is required to integrate your account.";
  } else if (error === "missing_permissions") {
    message = "Microsoft authorization did not grant Mail.Send permission. Please consent to the requested sending permissions.";
  } else if (error === "admin_consent_required") {
    message = "Your Microsoft 365 organization requires IT administrator approval for third-party email dispatch. Please ask your administrator to grant consent.";
  } else if (error === "pkce_verification_failed") {
    message = "Security verification failed (PKCE challenge validation). Please try again.";
  } else if (error === "missing_refresh_token") {
    message = "Offline access was not granted. Please ensure you check the boxes to grant permissions during authorization.";
  } else if (error === "token_exchange_failed") {
    message = "Failed to exchange authorization code with the provider. Please verify your connection and try again.";
  } else if (error === "disconnect_failed") {
    message = "Failed to fully disconnect the integration. Please try again.";
  } else if (error === "smtp_verification_failed") {
    message = "Failed to verify email credentials with provider. Please check your settings.";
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

  // Fetch integration, organization, and email templates concurrently to maximize performance
  const [integration, org, rawTemplates] = await Promise.all([
    prisma.emailIntegration.findUnique({
      where: { organizationId: user.organizationId },
      select: {
        id: true,
        email: true,
        provider: true,
        updatedAt: true,
        lastVerifiedAt: true,
        tokenExpiresAt: true,
        smtpHost: true,
        smtpPort: true,
      },
    }),
    prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        businessType: true,
        customStatusLabels: true,
        formConfig: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionStartedAt: true,
        subscriptionExpiresAt: true,
        paymentDueAt: true,
        pastDueSince: true,
        suspendedAt: true,
      },
    }),
    prisma.emailTemplate.findMany({
      where: { organizationId: user.organizationId },
      select: {
        type: true,
        subject: true,
        body: true,
        updatedAt: true,
      },
    }),
  ]);

  const businessTypeLabel =
    org?.businessType === "Gym"
      ? "Gym"
      : org?.businessType === "Fitness_Studio"
        ? "Fitness Studio"
        : "General";

  const resolvedLabels = org
    ? resolveAllStatusLabels(org.customStatusLabels, org.businessType)
    : {};

  const templatesMap: Partial<Record<TemplateType, { subject: string; body: string; updatedAt?: Date }>> = {};
  for (const t of rawTemplates) {
    templatesMap[t.type] = {
      subject: t.subject,
      body: t.body,
      updatedAt: t.updatedAt,
    };
  }

  const aiPrompt = org
    ? buildAIPrompt(org.name, {
        businessType: org.businessType,
        statusLabels: parseCustomStatusLabels(org.customStatusLabels),
      })
    : "";

  return (
    <div className="space-y-6 sm:space-y-8 w-full">
      <StatusMessage success={success} error={error} />

      {/* Organization */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm">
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
              <dl className="grid gap-3 sm:grid-cols-3">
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
                <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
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

      {/* Pipeline Status Tags */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm">
          <StatusLabelsManager
            initialLabels={resolvedLabels}
            businessType={org.businessType}
          />
        </div>
      )}

      {/* Email Templates & AI Copywriter */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm">
          <EmailTemplatesManager
            initialTemplates={templatesMap}
            organizationName={org.name}
            businessType={org.businessType}
            aiPrompt={aiPrompt}
          />
        </div>
      )}

      {/* Subscription */}
      {org && <ClientSubscriptionCard organization={org} />}

      {/* Email Integration */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4">
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
            <Mail className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-4 w-full">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Email Integration
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Connect Gmail or your business email provider to send automated welcome emails and follow-ups.
              </p>
            </div>

            <EmailIntegrationManager initialIntegration={integration} />
          </div>
        </div>
      </div>

      {/* Website Integration */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm">
        <WebsiteIntegration
          slug={org?.slug ?? null}
          initialConfig={org?.formConfig}
          businessType={org?.businessType}
        />
      </div>
    </div>
  );
}

export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <div className="space-y-8 sm:space-y-10 w-full max-w-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Manage your organization, email integration, website connection, and subscription.
        </p>
      </div>

      <Suspense fallback={<DashboardLoadingView />}>
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

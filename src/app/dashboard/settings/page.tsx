import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Mail, CheckCircle2, AlertTriangle, Settings2 } from "lucide-react";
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
      <div className="rounded-xl border border-border/70 bg-card p-8 sm:p-12 text-center shadow-xs space-y-3 w-full">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
          <Settings2 className="size-6" />
        </div>
        <h3 className="text-base font-bold text-foreground">Workspace Configuration Locked</h3>
        <p className="mx-auto max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Your account is not linked to an active workspace organization yet. Once linked by an administrator, your email integration, pipeline tags, AI templates, and website embed code can be managed here.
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

      {/* Pipeline Status Tags */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5.5 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
          <StatusLabelsManager
            initialLabels={resolvedLabels}
            businessType={org.businessType}
          />
        </div>
      )}

      {/* Email Templates & AI Copywriter */}
      {org && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5.5 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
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
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5.5 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-2xs">
            <Mail className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-4 w-full">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-foreground">
                  Email Integration
                </h2>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Dispatch
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                Connect your business email provider or OAuth account to send automated welcome emails and scheduled follow-ups.
              </p>
            </div>

            <EmailIntegrationManager initialIntegration={integration} />
          </div>
        </div>
      </div>

      {/* Website Integration */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5.5 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md">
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
    <div className="space-y-6 sm:space-y-8 w-full max-w-full">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-2xs">
            <Settings2 className="size-3.5 text-primary" />
            <span>Workspace Configuration & Settings</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Configure pipeline stages, AI email templates, provider integrations, and website embeds.
        </p>
      </div>

      <Suspense fallback={<DashboardLoadingView />}>
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

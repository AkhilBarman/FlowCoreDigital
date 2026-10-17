import Link from "next/link";
import { notFound } from "next/navigation";
import { Users, Inbox, FileBarChart, Mail, Code } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import {
  SubscriptionStatusBadge,
  businessTypeLabel,
} from "@/components/subscription/subscription-status-badge";
import { cn } from "@/lib/utils";
import { OrgSettingsForm } from "./org-settings-form";
import { OrgSubscriptionSection } from "./org-subscription-section";

type Props = { params: Promise<{ id: string }> };

export default async function OrganizationDetailPage({ params }: Props) {
  const { id } = await params;

  const organization = await prisma.organization.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      webhookSecret: true,
      ownerEmail: true,
      allowedEmails: true,
      s1AutomationWebhookUrl: true,
      onboardingNotes: true,
      businessType: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
      subscriptionStartedAt: true,
      subscriptionExpiresAt: true,
      paymentDueAt: true,
      pastDueSince: true,
      suspendedAt: true,
      _count: { select: { leads: true, users: true, reports: true } },
    },
  });

  if (!organization) {
    notFound();
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

  return (
    <div className="space-y-8">
      {/* Breadcrumb + header */}
      <div className="space-y-4">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/admin" className="hover:text-foreground">
            Organizations
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-foreground">{organization.name}</span>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
                {organization.name}
              </h1>
              <SubscriptionStatusBadge status={organization.subscriptionStatus} />
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {businessTypeLabel(organization.businessType)} · Slug{" "}
              <span className="font-mono text-foreground font-semibold">{organization.slug}</span>
            </p>
          </div>
          <Link
            href={`/admin/organizations/${id}/leads`}
            prefetch
            className={cn(buttonVariants(), "h-9.5 rounded-xl px-4 text-xs font-semibold shadow-2xs shrink-0 self-start gap-1.5 cursor-pointer")}
          >
            <Users className="size-4" />
            View Leads
          </Link>
        </div>
      </div>

      {/* Subscription — primary control surface */}
      <OrgSubscriptionSection organization={organization} />

      {/* Operational snapshot */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Leads", value: organization._count.leads, icon: Inbox },
          { label: "Synced Users", value: organization._count.users, icon: Users },
          { label: "Report Snapshots", value: organization._count.reports, icon: FileBarChart },
        ].map((stat) => (
          <div
            key={stat.label}
            className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </p>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-2xs">
                <stat.icon className="size-4.5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold tabular-nums tracking-tight text-foreground sm:text-4xl">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Public intake */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
              <Code className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-foreground">Public lead intake</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Point client website forms here. Include the organization slug in the JSON
                body. FlowCore saves the lead, updates the dashboard, then triggers S1 if
                configured.
              </p>
            </div>
          </div>
          <pre className="mt-4 max-w-full overflow-x-auto rounded-xl border border-border/50 bg-muted/30 p-4 text-xs leading-relaxed">
{`POST ${baseUrl}/api/intake
Content-Type: application/json

{
  "organizationSlug": "${organization.slug}",
  "name": "Rahul Sharma",
  "phone": "+919999999999",
  "email": "rahul@gmail.com",
  "service": "Weight Loss",
  "source": "Website Form"
}`}
          </pre>
        </div>

        {/* Owner info */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-muted p-2.5 text-foreground ring-1 ring-border/60">
              <Mail className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Organization contact</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Primary owner and routing details.
              </p>
            </div>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Owner email</dt>
              <dd className="mt-0.5 font-medium break-all">{organization.ownerEmail}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Business type</dt>
              <dd className="mt-0.5 font-medium">
                {businessTypeLabel(organization.businessType)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Additional users</dt>
              <dd className="mt-0.5 font-medium">
                {organization.allowedEmails.length > 0
                  ? organization.allowedEmails.join(", ")
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <OrgSettingsForm organization={organization} />
    </div>
  );
}

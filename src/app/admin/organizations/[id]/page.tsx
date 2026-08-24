import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{organization.name}</h1>
          <p className="text-sm text-muted-foreground">
            Tenant controls, public intake, and S1 automation.
          </p>
        </div>
        <Link
          href={`/admin/organizations/${id}/leads`}
          prefetch
          className={buttonVariants({ className: "inline-flex shrink-0" })}
        >
          View leads for this organization
        </Link>
      </div>

      <OrgSubscriptionSection organization={organization} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="text-sm font-medium">Public lead intake</div>
          <p className="mt-2 text-xs text-muted-foreground">
            Point client website forms here. Include the organization slug in the JSON
            body. FlowCore saves the lead, updates the dashboard, then triggers S1 if
            configured in settings.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed">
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

        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="text-sm font-medium">Operational snapshot</div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Leads</dt>
              <dd className="font-medium tabular-nums">
                {organization._count.leads}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Synced users</dt>
              <dd className="font-medium tabular-nums">
                {organization._count.users}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Reports</dt>
              <dd className="font-medium tabular-nums">
                {organization._count.reports}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Owner</dt>
              <dd className="font-medium">{organization.ownerEmail}</dd>
            </div>
          </dl>
        </div>
      </div>

      <OrgSettingsForm organization={organization} />
    </div>
  );
}

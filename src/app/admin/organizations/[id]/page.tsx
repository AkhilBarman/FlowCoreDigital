import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { OrgSettingsForm } from "./org-settings-form";

type Props = { params: Promise<{ id: string }> };

export default async function OrganizationDetailPage({ params }: Props) {
  const { id } = await params;

  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{organization.name}</h1>
        <p className="text-sm text-muted-foreground">
          Tenant controls, webhook credentials, and automation endpoints.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <div className="text-sm font-medium">Webhook ingestion</div>
          <p className="mt-2 text-xs text-muted-foreground">
            Point your existing website enquiry form at this endpoint. Headers are
            required for tenant routing and authentication.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed">
{`POST ${baseUrl}/api/webhook/leads
Content-Type: application/json
X-FlowCore-Organization-Slug: ${organization.slug}
X-FlowCore-Webhook-Secret: ${organization.webhookSecret}

{
  "name": "Rahul Sharma",
  "phone": "+919999999999",
  "email": "rahul@gmail.com",
  "service": "Weight Loss",
  "source": "Website Form"
}`}
          </pre>
        </div>

        <div className="rounded-xl border bg-card p-5">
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

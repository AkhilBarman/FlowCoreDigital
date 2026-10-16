import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";

const LeadsTable = dynamic(
  () => import("@/components/leads/leads-table").then((m) => ({ default: m.LeadsTable })),
  { ssr: true },
);

export async function LeadsContent() {
  const user = await syncAppUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (!user.organizationId) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center shadow-sm backdrop-blur-md">
        <p className="text-sm font-medium text-foreground">Leads unlock after onboarding</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Once your account is linked to an organization, your enquiry inbox will open here.
        </p>
      </div>
    );
  }

  const [leads, org] = await Promise.all([
    prisma.lead.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        organizationId: true,
        name: true,
        phone: true,
        email: true,
        serviceInterested: true,
        source: true,
        notes: true,
        customFields: true,
        status: true,
        joined: true,
        lastFollowUpAt: true,
        followUpStage: true,
        followUpCount: true,
        automationActive: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        customStatusLabels: true,
        businessType: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Leads</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every enquiry in one place—prioritize follow-ups, update outcomes, and keep your
          pipeline honest.
        </p>
      </div>
      <LeadsTable
        initialLeads={leads}
        customStatusLabels={org?.customStatusLabels}
        businessType={org?.businessType}
      />
    </div>
  );
}

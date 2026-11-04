import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import { autoCloseExpiredFollowups } from "@/lib/followup-processor";
import { Users } from "lucide-react";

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
      <div className="rounded-xl border border-border/70 bg-card p-8 sm:p-12 text-center shadow-xs space-y-3">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
          <Users className="size-6" />
        </div>
        <h3 className="text-base font-bold text-foreground">Workspace Onboarding Required</h3>
        <p className="mx-auto max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Your account is not linked to an organization yet. Once your administrator links your email address, your incoming enquiries, pipeline stages, and follow-up sequences will appear here.
        </p>
      </div>
    );
  }

  // Ensure any leads past the 24-hour response window post Follow-up #2 are auto-closed to NOT_INTERESTED
  await autoCloseExpiredFollowups(user.organizationId).catch((err) => {
    console.error("[leads-content] autoCloseExpiredFollowups error:", err);
  });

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
        followups: {
          select: {
            id: true,
            sequenceDay: true,
            dueAt: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { sequenceDay: "asc" },
        },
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
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-2xs">
            <Users className="size-3.5 text-primary" />
            <span>Enquiry Pipeline & CRM</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Leads
        </h1>
        <p className="max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Manage incoming leads, advance pipeline stages, and track automated email sequences in real time.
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

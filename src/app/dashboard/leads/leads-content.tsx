import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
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
    <div className="space-y-8 sm:space-y-10">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
            </span>
            <Users className="size-3.5" />
            Enquiry Pipeline & CRM
          </div>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Leads
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every enquiry in one place — prioritize follow-ups, update pipeline stages, and automate customer conversions.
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

import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { Mail, Phone, Tag, Globe, Calendar, CheckCircle2, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUS_LABEL } from "@/lib/lead-labels";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LeadStatus } from "@prisma/client";

type Props = { params: Promise<{ id: string }> };

const STATUS_PILL: Record<LeadStatus, string> = {
  NEW_LEAD: "bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-500/25",
  CONTACTED: "bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-500/25",
  JOINED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30",
  NOT_INTERESTED: "bg-slate-500/12 text-slate-700 dark:text-slate-300 ring-slate-500/20",
  FOLLOW_UP_PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-500/25",
};

export default async function OrganizationLeadsPage({ params }: Props) {
  const { id } = await params;

  const [organization, leads] = await Promise.all([
    prisma.organization.findUnique({
      where: { id },
      select: { id: true, name: true, slug: true },
    }),
    prisma.lead.findMany({
      where: { organizationId: id },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        serviceInterested: true,
        source: true,
        status: true,
        joined: true,
        automationActive: true,
        createdAt: true,
      },
    }),
  ]);

  if (!organization) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link href="/admin" className="hover:text-foreground">
              Organizations
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/admin/organizations/${id}`}
              className="hover:text-foreground"
            >
              {organization.name}
            </Link>
            <span aria-hidden>/</span>
            <span className="font-medium text-foreground">Leads</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Leads · {organization.name}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Enquiries for this organization only. Slug{" "}
            <span className="font-mono text-foreground font-semibold">{organization.slug}</span>
          </p>
        </div>
        <Link
          href={`/admin/organizations/${id}`}
          prefetch
          className={cn(buttonVariants({ variant: "outline" }), "h-9 rounded-xl px-4 text-xs font-semibold border-border/70 bg-card/60 shadow-2xs shrink-0 self-start")}
        >
          Organization Settings
        </Link>
      </div>

      {/* Cards Grid View */}
      {leads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-12 text-center text-sm text-muted-foreground shadow-xs backdrop-blur-md">
          <ShieldAlert className="mx-auto size-8 opacity-40 mb-2 text-muted-foreground" />
          <p className="font-semibold text-foreground">No leads for this organization yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Inbound lead submissions will automatically populate here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md transition-all duration-300 hover:border-border/90 hover:shadow-md"
            >
              <div className="space-y-4">
                {/* Header & Badges */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-foreground truncate text-base">
                      {lead.name}
                    </h2>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                      <Calendar className="size-3 shrink-0" />
                      <span>{format(lead.createdAt, "MMM d, yyyy")}</span>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1",
                      STATUS_PILL[lead.status]
                    )}
                  >
                    {LEAD_STATUS_LABEL[lead.status]}
                  </span>
                </div>

                {/* Automation & Joined Status */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 shadow-xs",
                      lead.automationActive
                        ? "bg-primary/10 text-primary ring-primary/20"
                        : "bg-muted text-muted-foreground ring-border/50"
                    )}
                  >
                    {lead.automationActive ? "Auto Active" : "Auto Stopped"}
                  </span>
                  {lead.joined && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20 shadow-xs">
                      <CheckCircle2 className="size-3" />
                      Joined
                    </span>
                  )}
                </div>

                {/* Details List */}
                <div className="space-y-2.5 pt-3 border-t border-border/40 text-xs">
                  {/* Service */}
                  <div className="flex items-center gap-2 text-foreground">
                    <Tag className="size-3.5 text-muted-foreground shrink-0" />
                    <span className="font-medium truncate" title={lead.serviceInterested}>
                      {lead.serviceInterested}
                    </span>
                  </div>

                  {/* Source */}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Globe className="size-3.5 shrink-0" />
                    <span className="truncate" title={lead.source}>
                      {lead.source}
                    </span>
                  </div>

                  {/* Phone */}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="size-3.5 shrink-0" />
                    {lead.phone ? (
                      <a
                        href={`tel:${lead.phone}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {lead.phone}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </div>

                  {/* Email */}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" />
                    {lead.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        className="font-medium text-foreground hover:underline truncate"
                        title={lead.email}
                      >
                        {lead.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

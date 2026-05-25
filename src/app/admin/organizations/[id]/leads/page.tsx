import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUS_LABEL } from "@/lib/lead-labels";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link href="/admin" className="hover:text-foreground">
              Organizations
            </Link>
            <span aria-hidden>/</span>
            <span className="text-foreground">{organization.name}</span>
            <span aria-hidden>/</span>
            <span className="font-medium text-foreground">Leads</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads · {organization.name}</h1>
          <p className="text-sm text-muted-foreground">
            Enquiries for this organization only. Slug{" "}
            <span className="font-mono text-foreground">{organization.slug}</span>
          </p>
        </div>
        <Link
          href={`/admin/organizations/${id}`}
          prefetch
          className={cn(buttonVariants({ variant: "outline" }), "shrink-0 self-start")}
        >
          Organization settings &amp; webhook
        </Link>
      </div>

      {/* Desktop/Tablet Table View */}
      <div className="hidden md:block">
        <ScrollArea className="w-full rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Automation</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-10 text-center text-sm text-muted-foreground">
                    No leads for this organization yet.
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.phone ?? "—"}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {lead.email ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {lead.serviceInterested}
                    </TableCell>
                    <TableCell className="max-w-[160px] truncate">{lead.source}</TableCell>
                    <TableCell>{LEAD_STATUS_LABEL[lead.status]}</TableCell>
                    <TableCell>{lead.joined ? "Yes" : "No"}</TableCell>
                    <TableCell>{lead.automationActive ? "Active" : "Stopped"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {format(lead.createdAt, "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Mobile Stacked Card View */}
      <div className="md:hidden space-y-4">
        {leads.length === 0 ? (
          <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
            No leads for this organization yet.
          </div>
        ) : (
          leads.map((lead) => (
            <div
              key={lead.id}
              className="rounded-2xl border border-border/50 bg-card/50 p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground truncate text-base">
                    {lead.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Created {format(lead.createdAt, "MMM d, yyyy")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 shadow-sm",
                      lead.automationActive
                        ? "bg-primary/10 text-primary ring-primary/20"
                        : "bg-muted text-muted-foreground ring-border/50"
                    )}
                  >
                    {lead.automationActive ? "Auto Active" : "Auto Stopped"}
                  </span>
                  {lead.joined && (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 shadow-sm">
                      Joined
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm pt-3 border-t border-border/40">
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Phone</span>
                  {lead.phone ? (
                    <a
                      href={`tel:${lead.phone}`}
                      className="mt-0.5 block text-foreground font-medium hover:underline text-xs"
                    >
                      {lead.phone}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-muted-foreground text-xs">—</span>
                  )}
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Email</span>
                  {lead.email ? (
                    <a
                      href={`mailto:${lead.email}`}
                      className="mt-0.5 block text-foreground font-medium hover:underline truncate text-xs"
                      title={lead.email}
                    >
                      {lead.email}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-muted-foreground text-xs">—</span>
                  )}
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Service</span>
                  <span className="mt-0.5 block text-foreground font-medium truncate text-xs" title={lead.serviceInterested}>
                    {lead.serviceInterested}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Source</span>
                  <span className="mt-0.5 block text-muted-foreground text-xs truncate" title={lead.source}>
                    {lead.source}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Status</span>
                  <span className="mt-0.5 inline-block text-xs font-semibold text-foreground bg-muted px-2 py-0.5 rounded-md border border-border/40">
                    {LEAD_STATUS_LABEL[lead.status]}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

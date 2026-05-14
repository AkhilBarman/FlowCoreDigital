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
        appointmentBooked: true,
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
              <TableHead>Appt</TableHead>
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
                  <TableCell>{lead.appointmentBooked ? "Yes" : "No"}</TableCell>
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
  );
}

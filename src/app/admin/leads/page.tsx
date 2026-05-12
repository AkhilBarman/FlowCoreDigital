import Link from "next/link";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUS_LABEL } from "@/lib/lead-labels";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export default async function AdminLeadsPage() {
  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
    take: 1000,
    include: { organization: { select: { name: true, slug: true } } },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">All leads</h1>
        <p className="text-sm text-muted-foreground">
          Cross-tenant monitoring for platform operations. Client dashboards remain
          isolated to their own organization.
        </p>
      </div>

      <ScrollArea className="w-full rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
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
                <TableCell colSpan={11} className="py-10 text-center text-sm">
                  No leads ingested yet.
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="whitespace-nowrap">
                    <Link
                      href={`/admin/organizations/${lead.organizationId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {lead.organization.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {lead.organization.slug}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{lead.name}</TableCell>
                  <TableCell>{lead.phone ?? "—"}</TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {lead.email ?? "—"}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {lead.serviceInterested}
                  </TableCell>
                  <TableCell className="max-w-[160px] truncate">
                    {lead.source}
                  </TableCell>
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

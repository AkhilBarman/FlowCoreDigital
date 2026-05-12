"use client";

import { memo, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lead } from "@prisma/client";
import { LeadStatus } from "@prisma/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { Inbox, Loader2 } from "lucide-react";
import { LEAD_STATUS_LABEL, LEAD_STATUS_ORDER } from "@/lib/lead-labels";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

type LeadRow = Lead;

async function patchLead(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/leads/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload?.error ?? "Update failed");
  }
  return res.json() as Promise<{ lead: Lead }>;
}

const STATUS_PILL: Record<LeadStatus, string> = {
  NEW_LEAD:
    "bg-sky-500/15 text-sky-900 ring-sky-500/25 dark:text-sky-100",
  CONTACTED:
    "bg-violet-500/15 text-violet-900 ring-violet-500/25 dark:text-violet-100",
  APPOINTMENT_BOOKED:
    "bg-amber-500/15 text-amber-950 ring-amber-500/30 dark:text-amber-100",
  JOINED:
    "bg-emerald-500/15 text-emerald-950 ring-emerald-500/30 dark:text-emerald-100",
  NOT_INTERESTED:
    "bg-slate-500/12 text-slate-800 ring-slate-500/20 dark:text-slate-200",
  FOLLOW_UP_PENDING:
    "bg-orange-500/15 text-orange-950 ring-orange-500/25 dark:text-orange-100",
};

type LeadRowViewProps = {
  lead: LeadRow;
  onPatch: (id: string, patch: Record<string, unknown>) => void;
};

const LeadRowView = memo(function LeadRowView({ lead, onPatch }: LeadRowViewProps) {
  return (
    <TableRow
      className={cn(
        "border-border/50 transition-colors duration-150",
        "hover:bg-muted/50",
      )}
    >
      <TableCell className="font-medium text-foreground">{lead.name}</TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {lead.phone ?? "—"}
      </TableCell>
      <TableCell className="max-w-[220px] truncate text-muted-foreground">
        {lead.email ?? "—"}
      </TableCell>
      <TableCell className="max-w-[220px] truncate">{lead.serviceInterested}</TableCell>
      <TableCell className="max-w-[160px] truncate text-muted-foreground">
        {lead.source}
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span
            className={cn(
              "inline-flex w-fit shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1",
              STATUS_PILL[lead.status],
            )}
          >
            {LEAD_STATUS_LABEL[lead.status]}
          </span>
          <Select
            value={lead.status}
            onValueChange={(value) => onPatch(lead.id, { status: value as LeadStatus })}
          >
            <SelectTrigger className="h-9 w-full min-w-[180px] border-border/70 bg-background/80 text-left text-sm shadow-sm backdrop-blur-sm sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl">
              {LEAD_STATUS_ORDER.map((status) => (
                <SelectItem key={status} value={status}>
                  {LEAD_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-center">
          <Checkbox
            checked={lead.appointmentBooked}
            onCheckedChange={(checked) =>
              onPatch(lead.id, { appointmentBooked: Boolean(checked) })
            }
            className="border-border/80 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-center">
          <Checkbox
            checked={lead.joined}
            onCheckedChange={(checked) => onPatch(lead.id, { joined: Boolean(checked) })}
            className="border-border/80 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {lead.lastFollowUpAt ? format(lead.lastFollowUpAt, "MMM d, yyyy") : "—"}
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {format(lead.createdAt, "MMM d, yyyy")}
      </TableCell>
      <TableCell>
        <Badge
          variant={lead.automationActive ? "default" : "secondary"}
          className={cn(
            "rounded-full px-2.5 font-medium shadow-sm",
            lead.automationActive &&
              "bg-primary/90 shadow-primary/20 hover:bg-primary/80",
          )}
        >
          {lead.automationActive ? "Active" : "Stopped"}
        </Badge>
      </TableCell>
    </TableRow>
  );
});

LeadRowView.displayName = "LeadRowView";

export function LeadsTable({ initialLeads }: { initialLeads: LeadRow[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [pendingSave, setPendingSave] = useState(false);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  const onPatch = useCallback((id: string, patch: Record<string, unknown>) => {
    void (async () => {
      setPendingSave(true);
      try {
        const { lead: updated } = await patchLead(id, patch);
        setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
        toast.success("Lead updated");
        queueMicrotask(() => {
          router.refresh();
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Update failed");
      } finally {
        setPendingSave(false);
      }
    })();
  }, [router]);

  return (
    <div className="animate-in fade-in duration-200 space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/50 bg-muted/25 px-4 py-3 text-sm text-muted-foreground backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="max-w-3xl leading-relaxed">
          When someone books or becomes a customer, follow-ups wind down automatically so
          nobody gets the wrong message.
        </p>
        {pendingSave ? (
          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-foreground">
            <Loader2 className="size-3.5 animate-spin text-primary" />
            Saving…
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm backdrop-blur-md">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow className="border-border/60 bg-muted/40 hover:bg-muted/40">
                <TableHead className="min-w-[140px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Lead
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Phone
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Email
                </TableHead>
                <TableHead className="min-w-[160px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Service
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Source
                </TableHead>
                <TableHead className="min-w-[220px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Appt
                </TableHead>
                <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Joined
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Last follow-up
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Created
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Automation
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="py-16">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                        <Inbox className="size-7" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">No leads yet</p>
                        <p className="mx-auto max-w-md text-sm text-muted-foreground">
                          New enquiries will appear here as soon as they arrive—your team
                          can respond from one place.
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead) => <LeadRowView key={lead.id} lead={lead} onPatch={onPatch} />)
              )}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
}

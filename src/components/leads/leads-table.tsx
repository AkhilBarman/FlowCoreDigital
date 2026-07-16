"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { Lead } from "@prisma/client";
import { LeadStatus } from "@prisma/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { Inbox, Loader2, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { applyLeadStatusPatch } from "@/lib/lead-patch";
import { LEAD_STATUS_DROPDOWN_ORDER, LEAD_STATUS_LABEL } from "@/lib/lead-labels";
import { Badge } from "@/components/ui/badge";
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
  JOINED:
    "bg-emerald-500/15 text-emerald-950 ring-emerald-500/30 dark:text-emerald-100",
  NOT_INTERESTED:
    "bg-slate-500/12 text-slate-800 ring-slate-500/20 dark:text-slate-200",
  FOLLOW_UP_PENDING:
    "bg-orange-500/15 text-orange-950 ring-orange-500/25 dark:text-orange-100",
};

type LeadRowViewProps = {
  lead: LeadRow;
  saving: boolean;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onDeleteClick: (id: string) => void;
};

const MotionTableRow = motion.create(TableRow);

function statusSelectItems(current: LeadStatus) {
  const showCurrentOutsideDropdown =
    !LEAD_STATUS_DROPDOWN_ORDER.includes(current);
  return (
    <>
      {showCurrentOutsideDropdown ? (
        <SelectItem value={current}>
          {LEAD_STATUS_LABEL[current]} (legacy)
        </SelectItem>
      ) : null}
      {LEAD_STATUS_DROPDOWN_ORDER.map((status) => (
        <SelectItem key={status} value={status}>
          {LEAD_STATUS_LABEL[status]}
        </SelectItem>
      ))}
    </>
  );
}

const LeadRowView = memo(function LeadRowView({
  lead,
  saving,
  onStatusChange,
  onDeleteClick,
}: LeadRowViewProps) {
  return (
    <MotionTableRow
      initial={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -12 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "border-border/50 transition-colors duration-150",
        "hover:bg-muted/50",
        saving && "bg-muted/30",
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
              "inline-flex w-fit shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition-colors duration-150",
              STATUS_PILL[lead.status],
            )}
          >
            {LEAD_STATUS_LABEL[lead.status]}
          </span>
          <Select
            value={lead.status}
            disabled={saving}
            onValueChange={(value) => onStatusChange(lead.id, value as LeadStatus)}
          >
            <SelectTrigger className="h-9 w-full min-w-[180px] border-border/70 bg-background/80 text-left text-sm shadow-sm backdrop-blur-sm sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl">
              {statusSelectItems(lead.status)}
            </SelectContent>
          </Select>
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {lead.lastFollowUpAt ? format(lead.lastFollowUpAt, "MMM d, yyyy") : "—"}
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {format(lead.createdAt, "MMM d, yyyy")}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Badge
            variant={lead.automationActive ? "default" : "secondary"}
            className={cn(
              "rounded-full px-2.5 font-medium shadow-sm transition-colors duration-150",
              lead.automationActive &&
                "bg-primary/90 shadow-primary/20 hover:bg-primary/80",
            )}
          >
            {lead.automationActive ? "Active" : "Stopped"}
          </Badge>
          {saving ? (
            <Loader2
              className="size-3.5 shrink-0 animate-spin text-muted-foreground"
              aria-label="Saving"
            />
          ) : null}
        </div>
      </TableCell>
      <TableCell>
        <Button
          variant="outline"
          size="icon"
          className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
          onClick={() => onDeleteClick(lead.id)}
          disabled={saving}
          title="Delete Lead"
        >
          <Trash2 className="size-4" />
          <span className="sr-only">Delete</span>
        </Button>
      </TableCell>
    </MotionTableRow>
  );
});

LeadRowView.displayName = "LeadRowView";

const LeadCardView = memo(function LeadCardView({
  lead,
  saving,
  onStatusChange,
  onDeleteClick,
}: LeadRowViewProps) {
  return (
    <motion.div
      initial={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -12 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "rounded-2xl border border-border/50 bg-card/50 p-5 shadow-sm backdrop-blur-md space-y-4 transition-colors duration-150",
        saving && "bg-muted/30"
      )}
    >
      {/* Top section: name & automation state */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground truncate text-base">
            {lead.name}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Created {format(lead.createdAt, "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant={lead.automationActive ? "default" : "secondary"}
            className={cn(
              "rounded-full px-2.5 font-medium shadow-sm transition-colors duration-150 text-[11px]",
              lead.automationActive &&
                "bg-primary/90 shadow-primary/20 hover:bg-primary/80"
            )}
          >
            {lead.automationActive ? "Active" : "Stopped"}
          </Badge>
          {saving ? (
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-label="Saving" />
          ) : null}
        </div>
      </div>

      {/* Middle section: contact details & other fields */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm pt-3.5 border-t border-border/40">
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Phone</span>
          {lead.phone ? (
            <a
              href={`tel:${lead.phone}`}
              className="mt-0.5 block text-foreground font-medium hover:underline text-xs sm:text-sm"
            >
              {lead.phone}
            </a>
          ) : (
            <span className="mt-0.5 block text-muted-foreground text-xs sm:text-sm">—</span>
          )}
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Email</span>
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="mt-0.5 block text-foreground font-medium hover:underline truncate text-xs sm:text-sm"
              title={lead.email}
            >
              {lead.email}
            </a>
          ) : (
            <span className="mt-0.5 block text-muted-foreground text-xs sm:text-sm">—</span>
          )}
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Service</span>
          <span className="mt-0.5 block text-foreground font-medium truncate text-xs sm:text-sm" title={lead.serviceInterested}>
            {lead.serviceInterested}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Source</span>
          <span className="mt-0.5 block text-muted-foreground text-xs sm:text-sm truncate" title={lead.source}>
            {lead.source}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Last Follow-up</span>
          <span className="mt-0.5 block text-muted-foreground text-xs sm:text-sm">
            {lead.lastFollowUpAt ? format(lead.lastFollowUpAt, "MMM d, yyyy") : "—"}
          </span>
        </div>
      </div>

      {/* Bottom section: status & deletion */}
      <div className="flex flex-col gap-2.5 pt-3 border-t border-border/40 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Status:</span>
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition-colors duration-150",
              STATUS_PILL[lead.status],
            )}
          >
            {LEAD_STATUS_LABEL[lead.status]}
          </span>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:flex-none">
            <Select
              value={lead.status}
              disabled={saving}
              onValueChange={(value) => onStatusChange(lead.id, value as LeadStatus)}
            >
              <SelectTrigger className="h-9 w-full border-border/70 bg-background/80 text-left text-sm shadow-sm backdrop-blur-sm sm:w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="backdrop-blur-xl">
                {statusSelectItems(lead.status)}
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline"
            size="default"
            className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 shrink-0"
            onClick={() => onDeleteClick(lead.id)}
            disabled={saving}
          >
            <Trash2 className="size-4 mr-1.5" />
            Delete
          </Button>
        </div>
      </div>
    </motion.div>
  );
});

LeadCardView.displayName = "LeadCardView";

export function LeadsTable({ initialLeads }: { initialLeads: LeadRow[] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const leadsRef = useRef(leads);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  useEffect(() => {
    leadsRef.current = leads;
  }, [leads]);

  const onStatusChange = useCallback((id: string, status: LeadStatus) => {
    const previous = leadsRef.current.find((l) => l.id === id);
    if (!previous || previous.status === status) return;

    const optimistic = applyLeadStatusPatch(previous, status);

    setLeads((prev) => prev.map((l) => (l.id === id ? optimistic : l)));
    setSavingIds((prev) => new Set(prev).add(id));

    void (async () => {
      try {
        const { lead: updated } = await patchLead(id, { status });
        setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
      } catch (e) {
        setLeads((prev) => prev.map((l) => (l.id === id ? previous : l)));
        toast.error(e instanceof Error ? e.message : "Update failed");
      } finally {
        setSavingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    })();
  }, []);

  const onDeleteClick = useCallback((id: string) => {
    setDeleteId(id);
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/leads/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error ?? "Request failed");
      }

      setLeads((prev) => prev.filter((l) => l.id !== deleteId));
      toast.success("Lead deleted successfully.");
      setDeleteId(null);
    } catch (e) {
      const errorDetail = e instanceof Error ? e.message : "An unknown error occurred";
      toast.error(`Unable to delete lead. ${errorDetail}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isDeleting) {
      e.preventDefault();
      void handleDelete();
    }
  };

  return (
    <div className="animate-in fade-in duration-200 space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/50 bg-muted/25 px-4 py-3 text-sm text-muted-foreground backdrop-blur-sm sm:px-5">
        <p className="max-w-3xl leading-relaxed">
          Set status to move the lead through your pipeline—{" "}
          <span className="font-medium text-foreground">New Lead</span> and{" "}
          <span className="font-medium text-foreground">Contacted</span> keep follow-ups
          running. <span className="font-medium text-foreground">Joined</span> or{" "}
          <span className="font-medium text-foreground">Not interested</span> stops
          automation automatically.
        </p>
      </div>

      {/* Desktop/Tablet Table View */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-border/60 bg-card/50 shadow-sm backdrop-blur-md">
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
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Last follow-up
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Created
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Automation
                </TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {leads.length === 0 ? (
                  <motion.tr
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="hover:bg-transparent"
                  >
                    <TableCell colSpan={10} className="py-16">
                      <div className="flex flex-col items-center justify-center gap-3 text-center">
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                          <Inbox className="size-7" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-foreground">No leads yet</p>
                          <p className="mx-auto max-w-md text-sm text-muted-foreground">
                            New enquiries will appear here as soon as they arrive—your team can
                            respond from one place.
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </motion.tr>
                ) : (
                  leads.map((lead) => (
                    <LeadRowView
                      key={lead.id}
                      lead={lead}
                      saving={savingIds.has(lead.id)}
                      onStatusChange={onStatusChange}
                      onDeleteClick={onDeleteClick}
                    />
                  ))
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Mobile Stacked Card View */}
      <div className="md:hidden space-y-4">
        <AnimatePresence>
          {leads.length === 0 ? (
            <motion.div
              key="empty-mobile"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-border/60 bg-card/50 p-12 shadow-sm backdrop-blur-md"
            >
              <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  <Inbox className="size-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">No leads yet</p>
                  <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                    New enquiries will appear here as soon as they arrive.
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            leads.map((lead) => (
              <LeadCardView
                key={lead.id}
                lead={lead}
                saving={savingIds.has(lead.id)}
                onStatusChange={onStatusChange}
                onDeleteClick={onDeleteClick}
              />
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={deleteId !== null} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteId(null); }}>
        <DialogContent className="sm:max-w-sm" onKeyDown={handleKeyDown}>
          <DialogHeader>
            <DialogTitle>Delete Lead?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This lead will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteId(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting..." : "Delete Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

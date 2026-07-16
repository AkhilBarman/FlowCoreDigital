"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { Lead } from "@prisma/client";
import { LeadStatus } from "@prisma/client";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Inbox,
  Loader2,
  Trash2,
  Search,
  Filter,
  Mail,
  Phone,
  Calendar,
  Tag,
  MoreHorizontal,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

type LeadCardProps = {
  lead: LeadRow;
  saving: boolean;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onDeleteClick: (id: string) => void;
};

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

const LeadCard = memo(function LeadCard({
  lead,
  saving,
  onStatusChange,
  onDeleteClick,
}: LeadCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -12 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-border/50 bg-card/40 p-5 shadow-sm backdrop-blur-md transition-all duration-300",
        "hover:-translate-y-1 hover:shadow-md hover:border-border/80 hover:bg-card/60",
        saving && "opacity-75 bg-muted/20"
      )}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground truncate text-base group-hover:text-primary transition-colors">
              {lead.name}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Source: <span className="font-medium text-foreground">{lead.source}</span>
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200"
            onClick={() => onDeleteClick(lead.id)}
            disabled={saving}
            title="Delete Lead"
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Delete</span>
          </Button>
        </div>

        {/* Status Badge */}
        <div className="mt-3 flex items-center gap-2">
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition-colors duration-150",
              STATUS_PILL[lead.status],
            )}
          >
            {LEAD_STATUS_LABEL[lead.status]}
          </span>
          {saving && (
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-label="Saving" />
          )}
        </div>

        {/* Info Grid */}
        <div className="mt-4 space-y-3 pt-3.5 border-t border-border/30">
          {/* Service interested */}
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Tag className="size-3.5 text-muted-foreground shrink-0" />
            <span className="font-medium text-foreground truncate" title={lead.serviceInterested}>
              {lead.serviceInterested}
            </span>
          </div>

          {/* Contact info */}
          <div className="space-y-2 pt-1">
            {lead.email ? (
              <a
                href={`mailto:${lead.email}`}
                className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors truncate"
                title={lead.email}
              >
                <Mail className="size-3.5 shrink-0" />
                <span className="truncate">{lead.email}</span>
              </a>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted-foreground/50">
                <Mail className="size-3.5 shrink-0" />
                <span>No email provided</span>
              </div>
            )}

            {lead.phone ? (
              <a
                href={`tel:${lead.phone}`}
                className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                <Phone className="size-3.5 shrink-0" />
                <span>{lead.phone}</span>
              </a>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted-foreground/50">
                <Phone className="size-3.5 shrink-0" />
                <span>No phone provided</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dates & Actions footer */}
      <div className="mt-5 pt-3.5 border-t border-border/30">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-3">
          <div className="flex items-center gap-1">
            <Calendar className="size-3 shrink-0" />
            <span>Created {format(lead.createdAt, "MMM d, yyyy")}</span>
          </div>
          <span>
            {lead.lastFollowUpAt
              ? `Followed: ${format(lead.lastFollowUpAt, "MMM d, yyyy")}`
              : "No follow-ups"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Select
            value={lead.status}
            disabled={saving}
            onValueChange={(value) => onStatusChange(lead.id, value as LeadStatus)}
          >
            <SelectTrigger className="h-8.5 w-full border-border/70 bg-background/50 text-left text-xs shadow-sm backdrop-blur-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl">
              {statusSelectItems(lead.status)}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 shrink-0">
            {/* Future Actions Placeholders */}
            <Button
              variant="ghost"
              size="icon"
              className="size-8.5 text-muted-foreground hover:text-foreground hover:bg-muted/50"
              disabled={saving}
              title="More Actions"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

LeadCard.displayName = "LeadCard";

export function LeadsTable({ initialLeads }: { initialLeads: LeadRow[] }) {
  const [leads, setLeads] = useState(initialLeads);
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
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

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      search.trim() === "" ||
      lead.name.toLowerCase().includes(search.toLowerCase()) ||
      (lead.email && lead.email.toLowerCase().includes(search.toLowerCase())) ||
      lead.serviceInterested.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || lead.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="animate-in fade-in duration-200 space-y-6">
      {/* Top Info Banner */}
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

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1 pb-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
          <input
            type="text"
            placeholder="Search leads by name, email, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-lg border border-border/70 bg-background/50 pl-9 pr-4 text-sm shadow-sm backdrop-blur-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 focus:bg-background/80 text-foreground"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Filter className="size-4 text-muted-foreground/70" />
          <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val ?? "ALL")}>
            <SelectTrigger className="h-9 w-[180px] border-border/70 bg-background/50 text-left text-xs shadow-sm backdrop-blur-sm">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl">
              <SelectItem value="ALL">All Statuses</SelectItem>
              {LEAD_STATUS_DROPDOWN_ORDER.map((status) => (
                <SelectItem key={status} value={status}>
                  {LEAD_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid Card View */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {filteredLeads.length === 0 ? (
            <motion.div
              layout
              key={leads.length === 0 ? "empty-inbox" : "empty-search"}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className="col-span-full flex flex-col items-center justify-center gap-3 text-center py-20 rounded-2xl border border-border/50 bg-card/30 backdrop-blur-md"
            >
              {leads.length === 0 ? (
                <>
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                    <Inbox className="size-7" />
                  </div>
                  <div className="space-y-1 px-4">
                    <p className="text-sm font-semibold text-foreground">No leads yet</p>
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      New enquiries will appear here as soon as they arrive—your team can
                      respond from one place.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/30 text-muted-foreground ring-1 ring-border">
                    <Search className="size-7" />
                  </div>
                  <div className="space-y-1 px-4">
                    <p className="text-sm font-semibold text-foreground">No matching leads</p>
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      {"We couldn't find any leads matching your search or filter criteria. Try resetting them."}
                    </p>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            filteredLeads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                saving={savingIds.has(lead.id)}
                onStatusChange={onStatusChange}
                onDeleteClick={onDeleteClick}
              />
            ))
          )}
        </AnimatePresence>
      </motion.div>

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

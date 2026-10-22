"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lead } from "@prisma/client";
import { LeadStatus } from "@prisma/client";
import { toast } from "sonner";
import { format } from "date-fns";
import Link from "next/link";
import {
  Inbox,
  Loader2,
  Trash2,
  Search,
  Mail,
  Phone,
  Calendar,
  Tag,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  User,
  ArrowUpDown,
  Zap,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { applyLeadStatusPatch } from "@/lib/lead-patch";
import { LEAD_STATUS_DROPDOWN_ORDER, LEAD_STATUS_LABEL, LEAD_STATUS_ORDER } from "@/lib/lead-labels";
import { resolveAllStatusLabels } from "@/lib/custom-labels";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type FollowUpSummary = {
  id: string;
  sequenceDay: number;
  dueAt: Date | string;
  status: string;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type LeadRow = Lead & {
  followups?: FollowUpSummary[];
};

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

interface TimelineEvent {
  title: string;
  timestamp: Date | string | null;
  status: "completed" | "pending" | "cancelled" | "info";
  description: string;
}

function getTimelineEvents(
  lead: LeadRow,
  statusLabels?: Record<LeadStatus, string>
): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const notInterestedLabel =
    statusLabels?.[LeadStatus.NOT_INTERESTED] || "Not Interested";
  const joinedLabel = statusLabels?.[LeadStatus.JOINED] || "Joined";

  // 1. Lead Created (Always Step 1)
  events.push({
    title: "Lead Created",
    timestamp: lead.createdAt,
    status: "completed",
    description: `Enquiry received from ${lead.source} for ${lead.serviceInterested}`,
  });

  // Extract linked follow-up items if present
  const fu1 = lead.followups?.find((f) => f.sequenceDay === 1);
  const fu2 = lead.followups?.find((f) => f.sequenceDay === 3);

  // 2. Follow-up 1 (Always Step 2)
  if (lead.followUpStage >= 1) {
    const timestamp =
      fu1 && fu1.status === "COMPLETED"
        ? fu1.updatedAt
        : lead.followUpStage === 1 && lead.lastFollowUpAt
        ? lead.lastFollowUpAt
        : new Date(new Date(lead.createdAt).getTime() + 24 * 60 * 60 * 1000);

    events.push({
      title: "Follow-up #1 Sent",
      timestamp,
      status: "completed",
      description: "Email automated follow-up (Day 1) sent successfully",
    });
  } else if (lead.automationActive) {
    const dueAt =
      fu1?.dueAt ||
      new Date(new Date(lead.createdAt).getTime() + 24 * 60 * 60 * 1000);
    events.push({
      title: "Follow-up #1 Pending",
      timestamp: dueAt,
      status: "pending",
      description: "Automated follow-up scheduled",
    });
  }

  // 3. Follow-up 2 (Always Step 3)
  if (lead.followUpStage >= 2) {
    const timestamp =
      lead.lastFollowUpAt ||
      (fu2 && fu2.status === "COMPLETED" ? fu2.updatedAt : null) ||
      new Date(new Date(lead.createdAt).getTime() + 3 * 24 * 60 * 60 * 1000);

    events.push({
      title: "Follow-up #2 Sent",
      timestamp,
      status: "completed",
      description: "Email automated follow-up (Day 3) sent successfully",
    });
  } else if (lead.automationActive) {
    const baseDate =
      lead.followUpStage === 1 && lead.lastFollowUpAt
        ? new Date(lead.lastFollowUpAt)
        : new Date(lead.createdAt);
    const offset =
      lead.followUpStage === 1
        ? 2 * 24 * 60 * 60 * 1000
        : 3 * 24 * 60 * 60 * 1000;
    const dueAt = fu2?.dueAt || new Date(baseDate.getTime() + offset);
    events.push({
      title: "Follow-up #2 Pending",
      timestamp: dueAt,
      status: "pending",
      description: "Automated follow-up scheduled",
    });
  }

  // 4. Automation Outcome (Always Step 4)
  if (!lead.automationActive) {
    let reason = "Automation completed or paused";
    let status: "cancelled" | "completed" | "info" = "cancelled";

    if (lead.status === "JOINED") {
      reason = `Automation stopped because the lead joined (${joinedLabel})`;
      status = "completed";
    } else if (lead.status === "NOT_INTERESTED") {
      reason = `Automation stopped because the lead is ${notInterestedLabel.toLowerCase()}`;
      status = "cancelled";
    }

    events.push({
      title: "Automation Stopped",
      timestamp: lead.updatedAt,
      status,
      description: reason,
    });
  } else if (lead.followUpStage >= 2) {
    // Both follow-ups have been dispatched. Lead is within the 24-hour response grace window.
    const autoCloseDueAt = new Date(
      new Date(lead.lastFollowUpAt || lead.updatedAt).getTime() +
        24 * 60 * 60 * 1000
    );

    events.push({
      title: "Auto-Close Pending (24h Window)",
      timestamp: autoCloseDueAt,
      status: "pending",
      description: `Response window active. Lead will automatically switch to ${notInterestedLabel} and stop automation 24 hours after Follow-up #2 unless converted.`,
    });
  }

  // Strictly preserve sequential funnel order:
  // 1: Lead Created -> 2: Follow-up #1 -> 3: Follow-up #2 -> 4: Automation Outcome
  return events;
}

type LeadCardProps = {
  lead: LeadRow;
  saving: boolean;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onDeleteClick: (id: string) => void;
  onViewDetails: (lead: LeadRow) => void;
  statusLabels: Record<LeadStatus, string>;
};

function statusSelectItems(
  current: LeadStatus,
  statusLabels: Record<LeadStatus, string> = LEAD_STATUS_LABEL
) {
  const showCurrentOutsideDropdown =
    !LEAD_STATUS_DROPDOWN_ORDER.includes(current);
  return (
    <>
      {showCurrentOutsideDropdown ? (
        <SelectItem value={current}>
          {statusLabels[current]} (legacy)
        </SelectItem>
      ) : null}
      {LEAD_STATUS_DROPDOWN_ORDER.map((status) => (
        <SelectItem key={status} value={status}>
          {statusLabels[status]}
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
  onViewDetails,
  statusLabels,
}: LeadCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -8 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-border/60 bg-card/60 p-5.5 shadow-xs backdrop-blur-md transition-all duration-300",
        "hover:border-border/90 hover:shadow-md",
        saving && "opacity-60"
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
            {statusLabels[lead.status]}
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
            <SelectTrigger className="h-9 min-w-[130px] w-auto max-w-[160px] rounded-xl border-border/70 bg-card/60 text-left text-xs shadow-2xs backdrop-blur-sm">
              <SelectValue>{statusLabels[lead.status]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl rounded-xl border-border/70">
              {statusSelectItems(lead.status, statusLabels)}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-xl text-xs px-3.5 font-semibold cursor-pointer border-border/70 bg-card/60 hover:bg-muted/60 hover:text-foreground shrink-0 shadow-2xs backdrop-blur-sm"
            onClick={() => onViewDetails(lead)}
            disabled={saving}
          >
            View Details
          </Button>
        </div>
      </div>
    </motion.div>
  );
});

LeadCard.displayName = "LeadCard";

export function LeadsTable({
  initialLeads,
  customStatusLabels,
  businessType,
}: {
  initialLeads: LeadRow[];
  customStatusLabels?: unknown;
  businessType?: string | null;
}) {
  const statusLabels = useMemo(
    () => resolveAllStatusLabels(customStatusLabels, businessType),
    [customStatusLabels, businessType]
  );

  const [leads, setLeads] = useState(initialLeads);
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "OLDEST" | "RECENTLY_UPDATED" | "NAME_AZ" | "NAME_ZA">("NEWEST");
  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(true);

  const leadsRef = useRef(leads);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  useEffect(() => {
    leadsRef.current = leads;
  }, [leads]);

  // Keep selected lead state in sync with updated leads list (e.g. status changes)
  useEffect(() => {
    if (selectedLead) {
      const current = leads.find((l) => l.id === selectedLead.id);
      if (current && (current.status !== selectedLead.status || current.automationActive !== selectedLead.automationActive || current.lastFollowUpAt !== selectedLead.lastFollowUpAt)) {
        setSelectedLead(current);
      }
    }
  }, [leads, selectedLead]);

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
      if (selectedLead?.id === deleteId) {
        setSelectedLead(null);
      }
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

  const handleCopyToClipboard = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedField(label);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Filter computations
  const counts = {
    ALL: leads.length,
    NEW_LEAD: leads.filter((l) => l.status === "NEW_LEAD").length,
    CONTACTED: leads.filter((l) => l.status === "CONTACTED").length,
    JOINED: leads.filter((l) => l.status === "JOINED").length,
    NOT_INTERESTED: leads.filter((l) => l.status === "NOT_INTERESTED").length,
    FOLLOW_UP_PENDING: leads.filter((l) => l.status === "FOLLOW_UP_PENDING").length,
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      search.trim() === "" ||
      lead.name.toLowerCase().includes(search.toLowerCase()) ||
      (lead.email && lead.email.toLowerCase().includes(search.toLowerCase())) ||
      (lead.phone && lead.phone.toLowerCase().includes(search.toLowerCase())) ||
      lead.serviceInterested.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || lead.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const sortedAndFilteredLeads = [...filteredLeads].sort((a, b) => {
    switch (sortBy) {
      case "NEWEST":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "OLDEST":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "RECENTLY_UPDATED":
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      case "NAME_AZ":
        return a.name.localeCompare(b.name);
      case "NAME_ZA":
        return b.name.localeCompare(a.name);
      default:
        return 0;
    }
  });

  return (
    <div className="animate-in fade-in duration-200 space-y-6">
      {/* Interactive Pipeline Automation Guide Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-linear-to-br from-card/85 via-primary/[0.03] to-card/65 p-4 sm:p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:border-primary/35 hover:shadow-md">
        {/* Ambient Gradient Glows */}
        <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-12 -bottom-12 size-40 rounded-full bg-emerald-500/10 blur-3xl" />

        {/* Top Header Row */}
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/25 shadow-2xs shrink-0">
              <Zap className="size-4 text-primary fill-primary/20" />
              <span className="absolute -top-0.5 -right-0.5 flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs sm:text-sm font-bold text-foreground tracking-tight">
                  Pipeline Automation Flow
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  <Sparkles className="size-2.5" />
                  Live Rules
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                Moving leads between stages governs your automated email follow-ups.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsGuideOpen((prev) => !prev)}
              className="h-8 gap-1.5 rounded-xl border-border/70 bg-card/60 px-3 text-xs font-semibold text-muted-foreground hover:bg-muted/60 hover:text-foreground cursor-pointer shadow-2xs backdrop-blur-sm"
            >
              <span>{isGuideOpen ? "Hide Details" : "Show Workflow"}</span>
              {isGuideOpen ? (
                <ChevronUp className="size-3.5 text-muted-foreground" />
              ) : (
                <ChevronDown className="size-3.5 text-muted-foreground" />
              )}
            </Button>
          </div>
        </div>

        {/* Expandable Flow Visualization */}
        <AnimatePresence initial={false}>
          {isGuideOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-border/40 space-y-3.5">
                {/* Two Visual Flow Lanes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
                  {/* Lane 1: Active Outreach */}
                  <div className="flex flex-col justify-between rounded-xl border border-primary/20 bg-background/50 p-3.5 backdrop-blur-sm shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="relative flex size-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                          Active Outreach
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        Emails Dispatch
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap pt-0.5">
                      <button
                        type="button"
                        onClick={() => setStatusFilter("NEW_LEAD")}
                        title={`Filter leads by ${statusLabels.NEW_LEAD}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs",
                          STATUS_PILL.NEW_LEAD,
                          statusFilter === "NEW_LEAD" && "ring-2 ring-primary ring-offset-1 ring-offset-background"
                        )}
                      >
                        <span>{statusLabels.NEW_LEAD}</span>
                      </button>

                      <ArrowRight className="size-3 text-muted-foreground/60 shrink-0" />

                      <button
                        type="button"
                        onClick={() => setStatusFilter("CONTACTED")}
                        title={`Filter leads by ${statusLabels.CONTACTED}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs",
                          STATUS_PILL.CONTACTED,
                          statusFilter === "CONTACTED" && "ring-2 ring-primary ring-offset-1 ring-offset-background"
                        )}
                      >
                        <span>{statusLabels.CONTACTED}</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 border-t border-border/30">
                      Keeps Day 1 and Day 3 follow-ups scheduled until response or manual update.
                    </p>
                  </div>

                  {/* Lane 2: Sequence Concluded */}
                  <div className="flex flex-col justify-between rounded-xl border border-border/70 bg-background/50 p-3.5 backdrop-blur-sm shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-slate-400" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          Automation Stopped
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        Outreach Safely Halted
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap pt-0.5">
                      <button
                        type="button"
                        onClick={() => setStatusFilter("JOINED")}
                        title={`Filter leads by ${statusLabels.JOINED}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs",
                          STATUS_PILL.JOINED,
                          statusFilter === "JOINED" && "ring-2 ring-emerald-500 ring-offset-1 ring-offset-background"
                        )}
                      >
                        <CheckCircle2 className="size-3 shrink-0" />
                        <span>{statusLabels.JOINED}</span>
                      </button>

                      <span className="text-[11px] text-muted-foreground/60 font-medium">or</span>

                      <button
                        type="button"
                        onClick={() => setStatusFilter("NOT_INTERESTED")}
                        title={`Filter leads by ${statusLabels.NOT_INTERESTED}`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs",
                          STATUS_PILL.NOT_INTERESTED,
                          statusFilter === "NOT_INTERESTED" && "ring-2 ring-slate-500 ring-offset-1 ring-offset-background"
                        )}
                      >
                        <XCircle className="size-3 shrink-0" />
                        <span>{statusLabels.NOT_INTERESTED}</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 border-t border-border/30">
                      Cancels all pending follow-ups to ensure converted or declined leads are never spammed.
                    </p>
                  </div>
                </div>

                {/* Smart 24-Hour Auto-Close Micro Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-6 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                      <Clock className="size-3.5" />
                    </div>
                    <div className="text-[11px] leading-relaxed">
                      <span className="font-bold text-amber-950 dark:text-amber-100">
                        24-Hour Response Window:
                      </span>{" "}
                      After Follow-up #2 is dispatched, leads automatically switch to{" "}
                      <span className="font-semibold underline decoration-amber-500/40">
                        {statusLabels.NOT_INTERESTED}
                      </span>{" "}
                      after 24 hours if no reply — or you can update their status anytime.
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 shrink-0">
                    Auto-Close Enabled
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Search, Filters and Sorting Controls */}
      <div className="flex flex-col gap-4">
        {/* Row 1: Search & Sorting */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
            <input
              type="text"
              placeholder="Search by name, email, phone or service…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9.5 w-full rounded-xl border border-border/70 bg-card/60 pl-10 pr-4 text-xs font-medium outline-none transition-all duration-200 placeholder:text-muted-foreground/50 focus:border-primary focus:ring-2 focus:ring-primary/20 text-foreground shadow-2xs backdrop-blur-sm"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-start">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <ArrowUpDown className="size-3.5 text-muted-foreground/70" />
              Sort:
            </span>
            <Select value={sortBy} onValueChange={(val) => setSortBy(val as "NEWEST" | "OLDEST" | "RECENTLY_UPDATED" | "NAME_AZ" | "NAME_ZA")}>
              <SelectTrigger className="h-9.5 w-[180px] rounded-xl border-border/70 bg-card/60 text-left text-xs shadow-2xs backdrop-blur-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="backdrop-blur-xl rounded-xl border-border/70">
                <SelectItem value="NEWEST">Newest First</SelectItem>
                <SelectItem value="OLDEST">Oldest First</SelectItem>
                <SelectItem value="RECENTLY_UPDATED">Recently Updated</SelectItem>
                <SelectItem value="NAME_AZ">Name A-Z</SelectItem>
                <SelectItem value="NAME_ZA">Name Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Row 2: Status Segmented Controls */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/60 bg-muted/30 p-1.5 backdrop-blur-sm sm:w-fit overflow-x-auto">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap",
              statusFilter === "ALL"
                ? "bg-background text-foreground shadow-2xs font-semibold border border-border/70"
                : "text-muted-foreground hover:bg-background/40 hover:text-foreground"
            )}
          >
            <span>All Leads</span>
            <span className={cn(
              "rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold transition-colors duration-200",
              statusFilter === "ALL"
                ? "bg-primary/15 text-primary"
                : "bg-muted text-muted-foreground"
            )}>
              {counts.ALL}
            </span>
          </button>

          {LEAD_STATUS_ORDER.map((status) => {
            const count = counts[status];
            const isSelected = statusFilter === status;
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap",
                  isSelected
                    ? "bg-background text-foreground shadow-2xs font-semibold border border-border/70"
                    : "text-muted-foreground hover:bg-background/40 hover:text-foreground"
                )}
              >
                <span>{statusLabels[status]}</span>
                <span className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold transition-colors duration-200",
                  isSelected
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Card View */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {sortedAndFilteredLeads.length === 0 ? (
            <motion.div
              layout
              key={leads.length === 0 ? "empty-inbox" : "empty-search"}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className="col-span-full flex flex-col items-center justify-center gap-4 text-center py-20 rounded-2xl border border-border/50 bg-card/60"
            >
              {leads.length === 0 ? (
                <>
                  <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                    <Inbox className="size-8" />
                  </div>
                  <div className="space-y-1.5 px-4">
                    <p className="text-sm font-semibold text-foreground">No leads yet</p>
                    <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
                      New enquiries will appear here as soon as they arrive. Set up your website integration to get started.
                    </p>
                    <div className="pt-5">
                      <Link
                        href="/dashboard/settings"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer")}
                      >
                        Configure Integration Instructions
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/30 text-muted-foreground ring-1 ring-border">
                    <Search className="size-7" />
                  </div>
                  <div className="space-y-1 px-4">
                    <p className="text-sm font-semibold text-foreground">No matching leads found</p>
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      We couldn&apos;t find any leads matching your search or filter criteria. Try clearing them.
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-5">
                      {search && (
                        <Button variant="outline" size="sm" onClick={() => setSearch("")} className="cursor-pointer">
                          Clear Search
                        </Button>
                      )}
                      {statusFilter !== "ALL" && (
                        <Button variant="outline" size="sm" onClick={() => setStatusFilter("ALL")} className="cursor-pointer">
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            sortedAndFilteredLeads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                saving={savingIds.has(lead.id)}
                onStatusChange={onStatusChange}
                onDeleteClick={onDeleteClick}
                onViewDetails={setSelectedLead}
                statusLabels={statusLabels}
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
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
              className="cursor-pointer"
            >
              {isDeleting ? "Deleting..." : "Delete Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Polished Lead Details Dialog / Modal */}
      <Dialog open={selectedLead !== null} onOpenChange={(open) => { if (!open) setSelectedLead(null); }}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-2xl max-h-[90vh] overflow-y-auto w-full backdrop-blur-xl"
        >
          {selectedLead && (
            <div className="space-y-6">
              {/* Profile Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/30 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-primary/10 p-3 text-primary ring-1 ring-primary/20 shrink-0">
                    <User className="size-6" />
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="text-xl font-bold truncate text-foreground leading-tight">
                      {selectedLead.name}
                    </DialogTitle>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>Source: <span className="font-semibold text-foreground">{selectedLead.source}</span></span>
                      <span>•</span>
                      <span>Joined: <span className="font-semibold text-foreground">{selectedLead.joined ? "Yes" : "No"}</span></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1",
                      STATUS_PILL[selectedLead.status]
                    )}
                  >
                    {statusLabels[selectedLead.status]}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 size-8 shrink-0 cursor-pointer"
                    onClick={() => {
                      onDeleteClick(selectedLead.id);
                    }}
                    title="Delete Lead"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Profile Body: Two Column Layout */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Left Column: Contact & Metadata (5/12 cols) */}
                <div className="md:col-span-5 space-y-5">
                  <div className="rounded-xl border border-border/50 bg-muted/20 p-4 space-y-4 shadow-2xs">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Contact Information
                    </h4>

                    {/* Email */}
                    <div className="space-y-1">
                      <div className="text-[11px] text-muted-foreground font-medium">Email Address</div>
                      {selectedLead.email ? (
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={`mailto:${selectedLead.email}`}
                            className="text-sm font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1.5 min-w-0 break-all"
                            title={selectedLead.email}
                          >
                            <Mail className="size-3.5 shrink-0 text-muted-foreground/70" />
                            <span>{selectedLead.email}</span>
                          </a>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer shrink-0"
                            onClick={() => handleCopyToClipboard(selectedLead.email || "", "Email")}
                            title="Copy Email"
                          >
                            {copiedField === "Email" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3" />}
                          </Button>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground/50 flex items-center gap-1.5">
                          <Mail className="size-3.5 shrink-0" />
                          <span>Not provided</span>
                        </div>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-1">
                      <div className="text-[11px] text-muted-foreground font-medium">Phone Number</div>
                      {selectedLead.phone ? (
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={`tel:${selectedLead.phone}`}
                            className="text-sm font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1.5 min-w-0"
                          >
                            <Phone className="size-3.5 shrink-0 text-muted-foreground/70" />
                            <span>{selectedLead.phone}</span>
                          </a>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer shrink-0"
                            onClick={() => handleCopyToClipboard(selectedLead.phone || "", "Phone")}
                            title="Copy Phone"
                          >
                            {copiedField === "Phone" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3" />}
                          </Button>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground/50 flex items-center gap-1.5">
                          <Phone className="size-3.5 shrink-0" />
                          <span>Not provided</span>
                        </div>
                      )}
                    </div>

                    {/* Service */}
                    <div className="space-y-1">
                      <div className="text-[11px] text-muted-foreground font-medium">Service Interested</div>
                      <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Tag className="size-3.5 text-muted-foreground/70 shrink-0" />
                        <span className="truncate">{selectedLead.serviceInterested}</span>
                      </div>
                    </div>

                    {/* Special Notes */}
                    {Boolean(selectedLead.notes) && (
                      <div className="space-y-1 pt-2 border-t border-border/40">
                        <div className="text-[11px] text-muted-foreground font-medium">Special Requests / Notes</div>
                        <p className="text-xs text-foreground bg-background/50 rounded-lg p-2.5 border border-border/50 whitespace-pre-wrap leading-relaxed">
                          {selectedLead.notes}
                        </p>
                      </div>
                    )}

                    {/* Custom Fields */}
                    {selectedLead.customFields &&
                      typeof selectedLead.customFields === "object" &&
                      Object.keys(selectedLead.customFields as object).length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-border/40">
                          <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                            Custom Form Responses
                          </div>
                          <div className="space-y-1.5">
                            {Object.entries(selectedLead.customFields as Record<string, unknown>).map(
                              ([key, val]) =>
                                key !== "notes" && val ? (
                                  <div key={key} className="flex justify-between text-xs gap-2">
                                    <span className="text-muted-foreground capitalize">{key.replace(/_/g, " ")}:</span>
                                    <span className="font-semibold text-foreground text-right">{String(val)}</span>
                                  </div>
                                ) : null
                            )}
                          </div>
                        </div>
                      )}
                  </div>

                  <div className="rounded-xl border border-border/50 bg-muted/20 p-4 space-y-3 shadow-2xs">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Metadata
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground shrink-0">Lead ID:</span>
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="font-mono text-foreground font-medium select-all truncate" title={selectedLead.id}>
                            {selectedLead.id}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-6 text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer shrink-0"
                            onClick={() => handleCopyToClipboard(selectedLead.id, "Lead ID")}
                            title="Copy Lead ID"
                          >
                            {copiedField === "Lead ID" ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                          </Button>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span className="text-foreground font-medium">{format(new Date(selectedLead.createdAt), "MMM d, yyyy")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Last Updated:</span>
                        <span className="text-foreground font-medium">{format(new Date(selectedLead.updatedAt), "MMM d, yyyy")}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Status & Timeline (7/12 cols) */}
                <div className="md:col-span-7 space-y-6">
                  {/* Status & Automation Management */}
                  <div className="rounded-xl border border-border/50 bg-muted/20 p-4 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Automation & Pipeline
                      </h4>
                      <div className="flex items-center gap-1.5">
                        <span className="relative flex size-2">
                          <span className={cn(
                            "absolute inline-flex h-full w-full rounded-full opacity-75",
                            selectedLead.automationActive ? "animate-ping bg-emerald-400" : "bg-slate-400"
                          )}></span>
                          <span className={cn(
                            "relative inline-flex rounded-full h-2 w-2",
                            selectedLead.automationActive ? "bg-emerald-500" : "bg-slate-400"
                          )}></span>
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          {selectedLead.automationActive ? "Active" : "Stopped"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1.5">
                      <label className="text-xs text-muted-foreground font-medium">Pipeline Status</label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={selectedLead.status}
                          disabled={savingIds.has(selectedLead.id)}
                          onValueChange={(value) => onStatusChange(selectedLead.id, value as LeadStatus)}
                        >
                          <SelectTrigger className="h-9 w-full border-border/70 bg-background/50 text-left text-xs shadow-sm backdrop-blur-sm">
                            <SelectValue>{statusLabels[selectedLead.status]}</SelectValue>
                          </SelectTrigger>
                          <SelectContent className="backdrop-blur-xl">
                            {statusSelectItems(selectedLead.status, statusLabels)}
                          </SelectContent>
                        </Select>
                        {savingIds.has(selectedLead.id) && (
                          <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Activity Timeline */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1">
                      Enquiry & Follow-up Timeline
                    </h4>

                    <div className="relative border-l border-border/60 ml-4.5 pl-6 space-y-6">
                      {getTimelineEvents(selectedLead, statusLabels).map((event, index) => {
                        let statusIcon = <Clock className="size-3.5 text-orange-500" />;
                        let statusColor = "bg-orange-500/10 border-orange-500/30";

                        if (event.status === "completed") {
                          statusIcon = <CheckCircle2 className="size-3.5 text-emerald-500" />;
                          statusColor = "bg-emerald-500/10 border-emerald-500/30";
                        } else if (event.status === "cancelled") {
                          statusIcon = <XCircle className="size-3.5 text-slate-500" />;
                          statusColor = "bg-slate-500/10 border-slate-500/30";
                        }

                        return (
                          <div key={index} className="relative group">
                            {/* Marker Icon on Timeline line */}
                            <span className={cn(
                              "absolute -left-10 top-0 flex items-center justify-center rounded-full border size-7 bg-card shrink-0 shadow-2xs transition-all duration-300",
                              statusColor
                            )}>
                              {statusIcon}
                            </span>

                            {/* Node details */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="text-xs font-semibold text-foreground leading-none">
                                  {event.title}
                                </h5>
                                {event.timestamp && (
                                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                    {format(new Date(event.timestamp), "MMM d, yyyy, h:mm a")}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground leading-normal pt-0.5">
                                {event.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  );
}

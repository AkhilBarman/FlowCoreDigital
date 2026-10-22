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
  Globe,
  Eye,
  X,
  ExternalLink,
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const LeadCard = memo(function LeadCard({
  lead,
  saving,
  onStatusChange,
  onDeleteClick,
  onViewDetails,
  statusLabels,
}: LeadCardProps) {
  const initials = getInitials(lead.name);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -8 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-border/70 bg-card/75 p-5 shadow-xs backdrop-blur-md transition-all duration-300",
        "hover:border-primary/40 hover:shadow-lg hover:-translate-y-0.5",
        saving && "opacity-60 pointer-events-none"
      )}
    >
      <div>
        {/* Card Header: Initials Avatar + Name + Source + Status Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {/* Initials Avatar */}
            <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary/20 via-primary/10 to-primary/5 text-primary border border-primary/25 font-bold text-xs shadow-2xs">
              {initials}
              {lead.automationActive && (
                <span className="absolute -top-1 -right-1 flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500 border border-background"></span>
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-foreground truncate text-sm sm:text-base group-hover:text-primary transition-colors tracking-tight">
                {lead.name}
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 truncate">
                <Globe className="size-3 text-muted-foreground/60 shrink-0" />
                <span className="truncate">{lead.source}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 shadow-2xs transition-colors duration-150",
                STATUS_PILL[lead.status]
              )}
            >
              {statusLabels[lead.status]}
            </span>

            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0 opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-all duration-200 cursor-pointer"
              onClick={() => onDeleteClick(lead.id)}
              disabled={saving}
              title="Delete Lead"
            >
              <Trash2 className="size-3.5" />
              <span className="sr-only">Delete</span>
            </Button>
          </div>
        </div>

        {/* Info Body */}
        <div className="mt-4 space-y-3 pt-3 border-t border-border/30">
          {/* Service interested badge */}
          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/25 px-3 py-2 text-xs">
            <Tag className="size-3.5 text-primary shrink-0" />
            <span className="font-semibold text-foreground truncate" title={lead.serviceInterested}>
              {lead.serviceInterested}
            </span>
          </div>

          {/* Contact info list */}
          <div className="space-y-1.5">
            {lead.email ? (
              <a
                href={`mailto:${lead.email}`}
                className="group/item flex items-center gap-2 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors truncate"
                title={lead.email}
              >
                <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted/60 text-muted-foreground group-hover/item:bg-primary/15 group-hover/item:text-primary transition-colors">
                  <Mail className="size-3" />
                </div>
                <span className="truncate font-medium">{lead.email}</span>
              </a>
            ) : (
              <div className="flex items-center gap-2 px-2 py-1 text-xs text-muted-foreground/50">
                <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted/30 text-muted-foreground/40">
                  <Mail className="size-3" />
                </div>
                <span>No email provided</span>
              </div>
            )}

            {lead.phone ? (
              <a
                href={`tel:${lead.phone}`}
                className="group/item flex items-center gap-2 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors"
                title={lead.phone}
              >
                <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted/60 text-muted-foreground group-hover/item:bg-primary/15 group-hover/item:text-primary transition-colors">
                  <Phone className="size-3" />
                </div>
                <span className="truncate font-medium">{lead.phone}</span>
              </a>
            ) : (
              <div className="flex items-center gap-2 px-2 py-1 text-xs text-muted-foreground/50">
                <div className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted/30 text-muted-foreground/40">
                  <Phone className="size-3" />
                </div>
                <span>No phone provided</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Card Footer: Metadata Dates + Actions */}
      <div className="mt-4 pt-3.5 border-t border-border/30 space-y-3">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="size-3 text-muted-foreground/60 shrink-0" />
            <span>{format(new Date(lead.createdAt), "MMM d, yyyy")}</span>
          </div>

          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground/80">
            {lead.followUpStage === 0 && "Stage 0 (New)"}
            {lead.followUpStage === 1 && "Follow-up #1 Sent"}
            {lead.followUpStage >= 2 && "Follow-up #2 Sent"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Select
            value={lead.status}
            disabled={saving}
            onValueChange={(value) => onStatusChange(lead.id, value as LeadStatus)}
          >
            <SelectTrigger className="h-9 min-w-[130px] w-auto max-w-[160px] rounded-xl border-border/70 bg-card/60 text-left text-xs font-semibold shadow-2xs backdrop-blur-sm">
              <SelectValue>{statusLabels[lead.status]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="backdrop-blur-xl rounded-xl border-border/70">
              {statusSelectItems(lead.status, statusLabels)}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 rounded-xl text-xs px-3 font-semibold cursor-pointer border-border/70 bg-card/60 hover:bg-primary/10 hover:border-primary/40 hover:text-primary shrink-0 shadow-2xs backdrop-blur-sm transition-all"
            onClick={() => onViewDetails(lead)}
            disabled={saving}
          >
            <Eye className="size-3.5" />
            <span>Details</span>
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
  const [isGuideOpen, setIsGuideOpen] = useState(false);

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
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 shadow-2xs select-none",
                          STATUS_PILL.NEW_LEAD
                        )}
                      >
                        <span>{statusLabels.NEW_LEAD}</span>
                      </span>

                      <ArrowRight className="size-3 text-muted-foreground/60 shrink-0" />

                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 shadow-2xs select-none",
                          STATUS_PILL.CONTACTED
                        )}
                      >
                        <span>{statusLabels.CONTACTED}</span>
                      </span>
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
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 shadow-2xs select-none",
                          STATUS_PILL.JOINED
                        )}
                      >
                        <CheckCircle2 className="size-3 shrink-0" />
                        <span>{statusLabels.JOINED}</span>
                      </span>

                      <span className="text-[11px] text-muted-foreground/60 font-medium select-none">or</span>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 shadow-2xs select-none",
                          STATUS_PILL.NOT_INTERESTED
                        )}
                      >
                        <XCircle className="size-3 shrink-0" />
                        <span>{statusLabels.NOT_INTERESTED}</span>
                      </span>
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

      {/* Search, Status Tabs and Sort Controls Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/40 p-2.5 sm:p-3.5 backdrop-blur-md shadow-xs">
        {/* Top Control Bar: Search Input + Result Counter + Sort Select */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Box with Prominent Icon Badge */}
          <div className="relative flex-1 min-w-0">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Search className="size-3.5" />
            </div>
            <input
              type="text"
              placeholder="Search leads by name, email, phone or service…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10.5 w-full rounded-xl border border-border/70 bg-background/60 pl-12 pr-9 text-xs font-medium outline-none transition-all duration-200 placeholder:text-muted-foreground/50 focus:border-primary focus:ring-2 focus:ring-primary/20 text-foreground shadow-2xs backdrop-blur-sm"
            />
            {Boolean(search) && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground/60 hover:text-foreground hover:bg-muted/50 cursor-pointer"
                title="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Sort & Meta Controls: Responsive split on mobile and aligned on desktop */}
          <div className="flex items-center gap-2 justify-between sm:justify-end shrink-0 w-full sm:w-auto">
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap px-2.5 py-1 rounded-lg bg-muted/40 border border-border/40 inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary inline-block"></span>
              <span>
                {filteredLeads.length} {filteredLeads.length === 1 ? "lead" : "leads"}
              </span>
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs font-semibold text-muted-foreground hidden sm:flex items-center gap-1 shrink-0">
                <ArrowUpDown className="size-3.5 text-muted-foreground/70" />
                <span>Sort:</span>
              </span>
              <Select
                value={sortBy}
                onValueChange={(val) =>
                  setSortBy(
                    val as
                      | "NEWEST"
                      | "OLDEST"
                      | "RECENTLY_UPDATED"
                      | "NAME_AZ"
                      | "NAME_ZA"
                  )
                }
              >
                <SelectTrigger className="h-10 w-[145px] sm:w-[165px] rounded-xl border-border/70 bg-background/60 text-left text-xs font-semibold shadow-2xs backdrop-blur-sm">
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
        </div>

        {/* Bottom Filter Strip: Edge-to-edge scrollable on mobile and tablet */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pt-2 border-t border-border/30">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0",
              statusFilter === "ALL"
                ? "bg-primary text-primary-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            <span>All Leads</span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold transition-colors",
                statusFilter === "ALL"
                  ? "bg-white/20 text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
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
                  "flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0",
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <span>{statusLabels[status]}</span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold transition-colors",
                    isSelected
                      ? "bg-white/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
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

      {/* Executive Sober Lead Details Modal */}
      <Dialog
        open={selectedLead !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLead(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-3xl md:max-w-4xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl border-border/80 bg-background/95 backdrop-blur-2xl shadow-2xl duration-200"
        >
          {selectedLead && (
            <div className="flex flex-col">
              {/* Modal Top Navigation & Hero Banner */}
              <div className="relative border-b border-border/60 bg-linear-to-b from-primary/[0.04] to-transparent p-5 sm:p-6 pb-5">
                <div className="flex items-start justify-between gap-4">
                  {/* Avatar & Lead Identity */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="relative flex size-12 sm:size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-primary/20 via-primary/10 to-primary/5 text-primary border border-primary/25 font-bold text-sm sm:text-base shadow-xs">
                      {getInitials(selectedLead.name)}
                      {selectedLead.automationActive && (
                        <span className="absolute -top-1 -right-1 flex size-3">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex size-3 rounded-full bg-emerald-500 border-2 border-background"></span>
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                          {selectedLead.name}
                        </DialogTitle>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 shadow-2xs",
                            STATUS_PILL[selectedLead.status]
                          )}
                        >
                          {statusLabels[selectedLead.status]}
                        </span>
                      </div>

                      {/* Sub-identity row */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Globe className="size-3 text-muted-foreground/70 shrink-0" />
                          <span className="truncate">{selectedLead.source}</span>
                        </span>

                        <span className="text-border">•</span>

                        <span className="inline-flex items-center gap-1.5">
                          <Tag className="size-3 text-primary shrink-0" />
                          <span className="font-medium text-foreground truncate">
                            {selectedLead.serviceInterested}
                          </span>
                        </span>

                        <span className="text-border">•</span>

                        <span className="inline-flex items-center gap-1 font-medium">
                          <span className="text-muted-foreground">Joined:</span>
                          <span
                            className={cn(
                              "font-semibold",
                              selectedLead.joined
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground"
                            )}
                          >
                            {selectedLead.joined ? "Yes" : "No"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Header Actions: Delete + Close */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-xl text-muted-foreground/70 hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                      onClick={() => onDeleteClick(selectedLead.id)}
                      title="Delete Lead"
                    >
                      <Trash2 className="size-4" />
                      <span className="sr-only">Delete</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-xl text-muted-foreground/70 hover:text-foreground hover:bg-muted/60 cursor-pointer transition-colors"
                      onClick={() => setSelectedLead(null)}
                      title="Close"
                    >
                      <X className="size-4" />
                      <span className="sr-only">Close</span>
                    </Button>
                  </div>
                </div>

                {/* Quick Status Bar Ribbon */}
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/60 p-2.5 sm:px-3.5 backdrop-blur-sm">
                  {/* Left: Automation State Badge */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="relative flex size-2">
                        <span
                          className={cn(
                            "absolute inline-flex h-full w-full rounded-full opacity-75",
                            selectedLead.automationActive
                              ? "animate-ping bg-emerald-400"
                              : "bg-slate-400"
                          )}
                        />
                        <span
                          className={cn(
                            "relative inline-flex size-2 rounded-full",
                            selectedLead.automationActive
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          )}
                        />
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {selectedLead.automationActive
                          ? "Outreach Automation Active"
                          : "Automation Stopped"}
                      </span>
                    </div>

                    <span className="text-border hidden sm:inline">•</span>

                    <span className="text-[11px] text-muted-foreground hidden sm:inline">
                      {selectedLead.followUpStage === 0 &&
                        "Stage 0 (New enquiry awaiting Day 1 follow-up)"}
                      {selectedLead.followUpStage === 1 &&
                        "Stage 1 (Follow-up #1 sent; Day 3 scheduled)"}
                      {selectedLead.followUpStage >= 2 &&
                        "Stage 2 (Both automated follow-ups sent)"}
                    </span>
                  </div>

                  {/* Right: Quick Pipeline Status Dropdown */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Pipeline Stage:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Select
                        value={selectedLead.status}
                        disabled={savingIds.has(selectedLead.id)}
                        onValueChange={(value) =>
                          onStatusChange(selectedLead.id, value as LeadStatus)
                        }
                      >
                        <SelectTrigger className="h-8.5 min-w-[140px] rounded-lg border-border/70 bg-background/80 text-left text-xs font-semibold shadow-2xs">
                          <SelectValue>{statusLabels[selectedLead.status]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent className="backdrop-blur-xl rounded-xl border-border/70">
                          {statusSelectItems(selectedLead.status, statusLabels)}
                        </SelectContent>
                      </Select>
                      {savingIds.has(selectedLead.id) && (
                        <Loader2 className="size-3.5 animate-spin text-muted-foreground shrink-0" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Modal Body: 2 Columns */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5 sm:p-6 items-start">
                {/* Left Column (5/12 cols): Contact Channels, Notes & System Info */}
                <div className="md:col-span-5 space-y-4">
                  {/* Contact Info Card */}
                  <div className="rounded-xl border border-border/60 bg-muted/15 p-4 space-y-3.5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2">
                      <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        Direct Contact
                      </h4>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        Instant Reach
                      </span>
                    </div>

                    {/* Email item */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                        Email Address
                      </span>
                      {selectedLead.email ? (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-border/50 bg-background/60 p-2 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <Mail className="size-3.5 text-primary shrink-0" />
                            <a
                              href={`mailto:${selectedLead.email}`}
                              className="text-xs font-semibold text-foreground hover:text-primary transition-colors truncate"
                              title={selectedLead.email}
                            >
                              {selectedLead.email}
                            </a>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-6 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                              onClick={() =>
                                handleCopyToClipboard(selectedLead.email || "", "Email")
                              }
                              title="Copy Email"
                            >
                              {copiedField === "Email" ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </Button>
                            <a
                              href={`mailto:${selectedLead.email}`}
                              className="flex size-6 items-center justify-center text-muted-foreground hover:text-primary rounded-md transition-colors"
                              title="Send Email"
                            >
                              <ExternalLink className="size-3" />
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-border/30 bg-background/30 p-2 text-xs text-muted-foreground/60">
                          <Mail className="size-3.5 text-muted-foreground/40 shrink-0" />
                          <span>No email provided</span>
                        </div>
                      )}
                    </div>

                    {/* Phone item */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                        Phone Number
                      </span>
                      {selectedLead.phone ? (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-border/50 bg-background/60 p-2 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <Phone className="size-3.5 text-primary shrink-0" />
                            <a
                              href={`tel:${selectedLead.phone}`}
                              className="text-xs font-semibold text-foreground hover:text-primary transition-colors truncate"
                              title={selectedLead.phone}
                            >
                              {selectedLead.phone}
                            </a>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-6 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                              onClick={() =>
                                handleCopyToClipboard(selectedLead.phone || "", "Phone")
                              }
                              title="Copy Phone"
                            >
                              {copiedField === "Phone" ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </Button>
                            <a
                              href={`tel:${selectedLead.phone}`}
                              className="flex size-6 items-center justify-center text-muted-foreground hover:text-primary rounded-md transition-colors"
                              title="Call Number"
                            >
                              <ExternalLink className="size-3" />
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-border/30 bg-background/30 p-2 text-xs text-muted-foreground/60">
                          <Phone className="size-3.5 text-muted-foreground/40 shrink-0" />
                          <span>No phone provided</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Special Notes / Requests (if any) */}
                  {Boolean(selectedLead.notes) && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 space-y-1.5 shadow-2xs">
                      <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                        Enquiry Notes & Requests
                      </span>
                      <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                        {selectedLead.notes}
                      </p>
                    </div>
                  )}

                  {/* Custom Form Fields (if any) */}
                  {selectedLead.customFields &&
                    typeof selectedLead.customFields === "object" &&
                    Object.keys(selectedLead.customFields as object).length > 0 && (
                      <div className="rounded-xl border border-border/60 bg-muted/15 p-3.5 space-y-2.5 shadow-2xs">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          Custom Form Answers
                        </span>
                        <div className="space-y-1.5">
                          {Object.entries(
                            selectedLead.customFields as Record<string, unknown>
                          ).map(([key, val]) =>
                            key !== "notes" && val ? (
                              <div
                                key={key}
                                className="flex items-center justify-between text-xs gap-2 py-1 border-b border-border/20 last:border-none"
                              >
                                <span className="text-muted-foreground capitalize">
                                  {key.replace(/_/g, " ")}:
                                </span>
                                <span className="font-semibold text-foreground text-right truncate">
                                  {String(val)}
                                </span>
                              </div>
                            ) : null
                          )}
                        </div>
                      </div>
                    )}

                  {/* System Metadata Card */}
                  <div className="rounded-xl border border-border/50 bg-muted/10 p-3.5 space-y-2 text-xs shadow-2xs">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      Record Details
                    </span>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-muted-foreground text-[11px]">Lead ID:</span>
                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          className="font-mono text-[11px] text-foreground font-medium select-all truncate max-w-[140px]"
                          title={selectedLead.id}
                        >
                          {selectedLead.id}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                          onClick={() =>
                            handleCopyToClipboard(selectedLead.id, "Lead ID")
                          }
                          title="Copy Lead ID"
                        >
                          {copiedField === "Lead ID" ? (
                            <Check className="size-2.5 text-emerald-500" />
                          ) : (
                            <Copy className="size-2.5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Created:</span>
                      <span className="text-foreground font-medium">
                        {format(new Date(selectedLead.createdAt), "MMM d, yyyy • h:mm a")}
                      </span>
                    </div>

                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Last Updated:</span>
                      <span className="text-foreground font-medium">
                        {format(new Date(selectedLead.updatedAt), "MMM d, yyyy • h:mm a")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column (7/12 cols): Journey Timeline */}
                <div className="md:col-span-7 space-y-4">
                  <div className="rounded-xl border border-border/60 bg-muted/15 p-4 sm:p-5 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <div>
                        <h4 className="text-xs font-bold text-foreground tracking-tight">
                          Enquiry & Follow-Up Journey
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Chronological timeline of automated outreach and customer lifecycle events
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        4 Stages
                      </span>
                    </div>

                    {/* Clean Timeline Stepper: Connecting lines strictly between nodes without overlapping icons */}
                    <div className="space-y-0 pt-1">
                      {(() => {
                        const events = getTimelineEvents(selectedLead, statusLabels);
                        return events.map((event, index) => {
                          const isLast = index === events.length - 1;

                          let statusIcon = (
                            <Clock className="size-3.5 text-amber-500 shrink-0" />
                          );
                          let nodeStyle =
                            "border-amber-500/30 text-amber-600 bg-amber-500/10";
                          let lineColor = "bg-border/80";

                          if (event.status === "completed") {
                            statusIcon = (
                              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            );
                            nodeStyle =
                              "border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/15";
                            lineColor = "bg-emerald-500/50";
                          } else if (event.status === "cancelled") {
                            statusIcon = (
                              <XCircle className="size-3.5 text-slate-400 shrink-0" />
                            );
                            nodeStyle =
                              "border-slate-500/30 text-slate-400 bg-slate-500/10";
                            lineColor = "bg-border/60";
                          }

                          return (
                            <div key={index} className="flex items-stretch gap-3.5 group">
                              {/* Left Column: Node Icon + Vertical Connecting Line strictly between nodes */}
                              <div className="flex flex-col items-center shrink-0">
                                {/* Node Circle with solid backing so nothing bleeds through */}
                                <div
                                  className={cn(
                                    "relative z-10 flex size-7 items-center justify-center rounded-full border shadow-2xs transition-transform duration-200 group-hover:scale-105 bg-card",
                                    nodeStyle
                                  )}
                                >
                                  {statusIcon}
                                </div>

                                {/* Continuous Connection Line strictly between nodes (never overlapping tick marks) */}
                                {!isLast && (
                                  <div
                                    className={cn(
                                      "w-0.5 grow min-h-6 my-1 rounded-full transition-colors",
                                      lineColor
                                    )}
                                  />
                                )}
                              </div>

                              {/* Right Column: Event Content */}
                              <div
                                className={cn(
                                  "min-w-0 flex-1",
                                  !isLast ? "pb-6" : "pb-1"
                                )}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                  <h5 className="text-xs font-bold text-foreground leading-tight">
                                    {event.title}
                                  </h5>
                                  {event.timestamp && (
                                    <span className="text-[10px] text-muted-foreground font-mono">
                                      {format(
                                        new Date(event.timestamp),
                                        "MMM d, yyyy • h:mm a"
                                      )}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                                  {event.description}
                                </p>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

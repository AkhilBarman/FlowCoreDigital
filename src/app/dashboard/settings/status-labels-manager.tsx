"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Tag, Save, RotateCcw, Check, Sparkles, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { LEAD_STATUS_LABEL } from "@/lib/lead-labels";
import { CustomStatusLabels } from "@/lib/custom-labels";

interface StatusLabelsManagerProps {
  initialLabels: Record<string, string>;
  businessType?: string;
}

export function StatusLabelsManager({
  initialLabels,
  businessType = "General",
}: StatusLabelsManagerProps) {
  const router = useRouter();
  const [labels, setLabels] = useState<Record<string, string>>({
    NEW_LEAD: initialLabels.NEW_LEAD || LEAD_STATUS_LABEL.NEW_LEAD,
    CONTACTED: initialLabels.CONTACTED || LEAD_STATUS_LABEL.CONTACTED,
    JOINED: initialLabels.JOINED || LEAD_STATUS_LABEL.JOINED,
    NOT_INTERESTED: initialLabels.NOT_INTERESTED || LEAD_STATUS_LABEL.NOT_INTERESTED,
  });

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleChange = (key: string, value: string) => {
    setLabels((prev) => ({ ...prev, [key]: value }));
    setSavedSuccess(false);
  };

  const handleReset = () => {
    const defaultLabels = {
      NEW_LEAD: LEAD_STATUS_LABEL.NEW_LEAD,
      CONTACTED: LEAD_STATUS_LABEL.CONTACTED,
      JOINED: LEAD_STATUS_LABEL.JOINED,
      NOT_INTERESTED: LEAD_STATUS_LABEL.NOT_INTERESTED,
    };
    setLabels(defaultLabels);
    toast.info("Tags reset to system presets. Click Save to apply.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/organization/settings/status-labels", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labels }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save status tags");
      }

      setSavedSuccess(true);
      toast.success("Pipeline status tags updated successfully!");
      router.refresh();
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error saving status tags");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 w-full">
      <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
        <Tag className="size-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-4 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Pipeline Status Tags
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary border border-primary/20">
                <Sparkles className="size-3" /> Multi-Tenant
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Customize how lead stages are labeled for your {businessType.replace("_", " ")} business.
              Automations & analytics dynamically follow your terminology.
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs text-muted-foreground hover:text-foreground h-8 gap-1.5"
          >
            <RotateCcw className="size-3.5" /> Reset Defaults
          </Button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-1">
          <div className="grid gap-3.5 sm:grid-cols-2">
            {/* NEW_LEAD */}
            <div className="space-y-1.5 rounded-xl border border-border/50 bg-background/50 p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="tag-new-lead" className="text-xs font-semibold text-foreground">
                  1. Incoming / New Lead
                </Label>
                <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                  Automation Active
                </span>
              </div>
              <Input
                id="tag-new-lead"
                value={labels.NEW_LEAD}
                onChange={(e) => handleChange("NEW_LEAD", e.target.value)}
                placeholder="e.g. New Patient, New Client, Inquiry"
                required
                className="h-9 text-sm"
              />
              <p className="text-[11px] text-muted-foreground">
                Assigned automatically when a lead enters the system.
              </p>
            </div>

            {/* CONTACTED */}
            <div className="space-y-1.5 rounded-xl border border-border/50 bg-background/50 p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="tag-contacted" className="text-xs font-semibold text-foreground">
                  2. In Progress / Contacted
                </Label>
                <span className="rounded bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                  Follow-ups Running
                </span>
              </div>
              <Input
                id="tag-contacted"
                value={labels.CONTACTED}
                onChange={(e) => handleChange("CONTACTED", e.target.value)}
                placeholder="e.g. Consultation Booked, Call Done"
                required
                className="h-9 text-sm"
              />
              <p className="text-[11px] text-muted-foreground">
                Assigned when you or your team engage with the lead.
              </p>
            </div>

            {/* JOINED / CONVERTED */}
            <div className="space-y-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="tag-joined" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-500" /> 3. Converted / Won
                </Label>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Stops Sequences
                </span>
              </div>
              <Input
                id="tag-joined"
                value={labels.JOINED}
                onChange={(e) => handleChange("JOINED", e.target.value)}
                placeholder="e.g. Joined, Client Won, Treatment Started"
                required
                className="h-9 text-sm"
              />
              <p className="text-[11px] text-muted-foreground">
                Marks lead as won. <strong>Cancels remaining follow-ups</strong> and credits conversion analytics.
              </p>
            </div>

            {/* NOT_INTERESTED */}
            <div className="space-y-1.5 rounded-xl border border-border/50 bg-background/50 p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="tag-not-interested" className="text-xs font-semibold text-foreground">
                  4. Disqualified / Lost
                </Label>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  Stops Sequences
                </span>
              </div>
              <Input
                id="tag-not-interested"
                value={labels.NOT_INTERESTED}
                onChange={(e) => handleChange("NOT_INTERESTED", e.target.value)}
                placeholder="e.g. Not Interested, Not A Fit, Lost"
                required
                className="h-9 text-sm"
              />
              <p className="text-[11px] text-muted-foreground">
                Marks lead as lost. Automatically cancels further automated outreach.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
            <Button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-9 gap-1.5 cursor-pointer shadow-sm text-xs font-medium"
            >
              {savedSuccess ? (
                <>
                  <Check className="size-3.5 text-emerald-400" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>{saving ? "Saving Tags..." : "Save Pipeline Tags"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

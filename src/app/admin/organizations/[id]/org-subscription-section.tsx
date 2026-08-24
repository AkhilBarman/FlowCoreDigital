"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { evaluateSubscriptionStatus } from "@/lib/subscription";

export interface OrgSubscriptionSectionModel {
  id: string;
  name: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartedAt: Date | string | null;
  subscriptionExpiresAt: Date | string | null;
  paymentDueAt: Date | string | null;
  pastDueSince: Date | string | null;
  suspendedAt: Date | string | null;
}

export function OrgSubscriptionSection({
  organization,
}: {
  organization: OrgSubscriptionSectionModel;
}) {
  const router = useRouter();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [isSuspendDialogOpen, setIsSuspendDialogOpen] = useState(false);
  const [isEditDatesOpen, setIsEditDatesOpen] = useState(false);

  const evaluation = evaluateSubscriptionStatus(organization);

  function formatDate(d?: Date | string | null) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatDateInput(d?: Date | string | null) {
    if (!d) return "";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "";
    return dateObj.toISOString().slice(0, 16);
  }

  function getStatusBadge(status: SubscriptionStatus) {
    switch (status) {
      case SubscriptionStatus.ACTIVE:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
            🟢 Active
          </span>
        );
      case SubscriptionStatus.TRIAL:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20">
            🟡 Trial
          </span>
        );
      case SubscriptionStatus.PAST_DUE:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400 ring-1 ring-orange-500/20">
            🟠 Past Due
          </span>
        );
      case SubscriptionStatus.SUSPENDED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20">
            🔴 Suspended
          </span>
        );
      case SubscriptionStatus.EXPIRED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-2.5 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 ring-1 ring-zinc-500/20">
            ⚫ Expired
          </span>
        );
      default:
        return <span className="text-xs font-medium">{status}</span>;
    }
  }

  async function executeAction(endpoint: string, actionName: string, payload?: unknown) {
    setLoadingAction(actionName);
    try {
      const res = await fetch(`/api/admin/organizations/${organization.id}/subscription/${endpoint}`, {
        method: payload ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: payload ? JSON.stringify(payload) : undefined,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? `${actionName} failed`);
      }

      toast.success(`Subscription successfully updated: ${actionName}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `${actionName} failed`);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSaveDates(formData: FormData) {
    const started = formData.get("subscriptionStartedAt") as string;
    const expires = formData.get("subscriptionExpiresAt") as string;
    const payment = formData.get("paymentDueAt") as string;

    const payload = {
      subscriptionStartedAt: started ? new Date(started).toISOString() : null,
      subscriptionExpiresAt: expires ? new Date(expires).toISOString() : null,
      paymentDueAt: payment ? new Date(payment).toISOString() : null,
    };

    setLoadingAction("save-dates");
    try {
      const res = await fetch(`/api/admin/organizations/${organization.id}/subscription`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to update dates");

      toast.success("Subscription dates updated");
      setIsEditDatesOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update dates");
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Subscription Management</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Super Admin controls for tenant plan, status, renewals, and lifecycle actions.
          </p>
        </div>
        <div>{getStatusBadge(organization.subscriptionStatus)}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-1 text-sm">
        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-xs text-muted-foreground">Plan</div>
          <div className="mt-1 font-semibold text-foreground">Growth</div>
          <div className="text-xs text-muted-foreground">$39 / month</div>
        </div>

        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-xs text-muted-foreground">Started Date</div>
          <div className="mt-1 font-medium text-foreground">{formatDate(organization.subscriptionStartedAt)}</div>
        </div>

        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-xs text-muted-foreground">Expires Date</div>
          <div className="mt-1 font-medium text-foreground">{formatDate(organization.subscriptionExpiresAt)}</div>
        </div>

        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-xs text-muted-foreground">Payment Due</div>
          <div className="mt-1 font-medium text-foreground">{formatDate(organization.paymentDueAt)}</div>
        </div>
      </div>

      {(organization.pastDueSince || organization.suspendedAt) && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          {organization.pastDueSince && (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.05] p-3 text-amber-600 dark:text-amber-400">
              <span className="font-semibold">Past Due Since:</span> {formatDate(organization.pastDueSince)}
            </div>
          )}
          {organization.suspendedAt && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.05] p-3 text-rose-600 dark:text-rose-400">
              <span className="font-semibold">Suspended At:</span> {formatDate(organization.suspendedAt)}
            </div>
          )}
        </div>
      )}

      {evaluation.reason && (
        <p className="text-xs text-muted-foreground bg-muted p-2.5 rounded-md">
          <span className="font-semibold text-foreground">Status Evaluation:</span> {evaluation.reason}
        </p>
      )}

      {/* Action Controls */}
      <div className="pt-2 border-t flex flex-wrap items-center gap-2">
        <Button
          variant="default"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => executeAction("extend", "Extend 30 Days")}
        >
          {loadingAction === "Extend 30 Days" ? "Extending…" : "Extend 30 Days"}
        </Button>

        {organization.subscriptionStatus !== SubscriptionStatus.ACTIVE && (
          <Button
            variant="outline"
            size="sm"
            disabled={loadingAction !== null}
            onClick={() => executeAction("reactivate", "Activate / Reactivate")}
          >
            {loadingAction === "Activate / Reactivate" ? "Processing…" : "Reactivate"}
          </Button>
        )}

        {organization.subscriptionStatus !== SubscriptionStatus.PAST_DUE && (
          <Button
            variant="outline"
            size="sm"
            disabled={loadingAction !== null}
            onClick={() => executeAction("past-due", "Mark Past Due")}
          >
            {loadingAction === "Mark Past Due" ? "Processing…" : "Mark Past Due"}
          </Button>
        )}

        {/* Suspend Action with Confirmation Dialog */}
        {organization.subscriptionStatus !== SubscriptionStatus.SUSPENDED && (
          <Dialog open={isSuspendDialogOpen} onOpenChange={setIsSuspendDialogOpen}>
            <DialogTrigger render={<Button variant="destructive" size="sm" disabled={loadingAction !== null} />}>
              Suspend
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="text-destructive">Suspend Organization</DialogTitle>
                <DialogDescription className="pt-2 text-muted-foreground leading-relaxed">
                  This organization will lose access to FlowCore. Their data will remain safe.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsSuspendDialogOpen(false)}
                  disabled={loadingAction !== null}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={loadingAction !== null}
                  onClick={async () => {
                    setIsSuspendDialogOpen(false);
                    await executeAction("suspend", "Suspend");
                  }}
                >
                  Confirm Suspension
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Edit Dates Dialog */}
        <Dialog open={isEditDatesOpen} onOpenChange={setIsEditDatesOpen}>
          <DialogTrigger render={<Button variant="ghost" size="sm" disabled={loadingAction !== null} />}>
            Edit Dates
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Subscription Dates</DialogTitle>
              <DialogDescription>
                Manually adjust subscription lifecycle dates for this organization.
              </DialogDescription>
            </DialogHeader>

            <form action={handleSaveDates} className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="subscriptionStartedAt">Started At</Label>
                <Input
                  id="subscriptionStartedAt"
                  name="subscriptionStartedAt"
                  type="datetime-local"
                  defaultValue={formatDateInput(organization.subscriptionStartedAt)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subscriptionExpiresAt">Expires At</Label>
                <Input
                  id="subscriptionExpiresAt"
                  name="subscriptionExpiresAt"
                  type="datetime-local"
                  defaultValue={formatDateInput(organization.subscriptionExpiresAt)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentDueAt">Payment Due At</Label>
                <Input
                  id="paymentDueAt"
                  name="paymentDueAt"
                  type="datetime-local"
                  defaultValue={formatDateInput(organization.paymentDueAt)}
                />
              </div>

              <DialogFooter className="pt-2">
                <Button variant="outline" type="button" onClick={() => setIsEditDatesOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loadingAction === "save-dates"}>
                  {loadingAction === "save-dates" ? "Saving…" : "Save Dates"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

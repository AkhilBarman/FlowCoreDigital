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

  // Dialog States
  const [activeModal, setActiveModal] = useState<
    "activate" | "past-due" | "suspend" | "reactivate" | "edit-dates" | null
  >(null);

  const evaluation = evaluateSubscriptionStatus(organization);

  function formatDate(d?: Date | string | null) {
    if (!d) return "—";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "—";
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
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

  async function executeEndpoint(endpoint: string, actionLabel: string, payload?: unknown) {
    setLoadingAction(actionLabel);
    try {
      const res = await fetch(`/api/admin/organizations/${organization.id}/subscription/${endpoint}`, {
        method: payload ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: payload ? JSON.stringify(payload) : undefined,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? `${actionLabel} failed`);
      }

      toast.success(`Subscription updated: ${actionLabel}`);
      setActiveModal(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `${actionLabel} failed`);
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSaveDates(formData: FormData) {
    const started = formData.get("subscriptionStartedAt") as string;
    const expires = formData.get("subscriptionExpiresAt") as string;
    const payment = formData.get("paymentDueAt") as string;

    const startedDate = started ? new Date(started) : null;
    const expiresDate = expires ? new Date(expires) : null;

    if (startedDate && expiresDate && expiresDate.getTime() < startedDate.getTime()) {
      toast.error("Subscription expiry date cannot be earlier than start date.");
      return;
    }

    const payload = {
      subscriptionStartedAt: startedDate ? startedDate.toISOString() : null,
      subscriptionExpiresAt: expiresDate ? expiresDate.toISOString() : null,
      paymentDueAt: payment ? new Date(payment).toISOString() : null,
    };

    await executeEndpoint("", "Dates Updated", payload);
  }

  const status = organization.subscriptionStatus;

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Subscription Management</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Super Admin controls for tenant plan, status, renewals, and lifecycle actions.
          </p>
        </div>
        <div>{getStatusBadge(status)}</div>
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
        <div className="text-xs text-muted-foreground bg-muted p-3 rounded-md border border-border/40">
          <span className="font-semibold text-foreground">Status Evaluation: </span>
          {evaluation.reason}
        </div>
      )}

      {/* DYNAMIC ACTION CONTROLS STRICTLY BASED ON STATUS */}
      <div className="pt-2 border-t flex flex-wrap items-center gap-2">
        {/* TRIAL Controls */}
        {status === SubscriptionStatus.TRIAL && (
          <Button
            variant="default"
            size="sm"
            disabled={loadingAction !== null}
            onClick={() => setActiveModal("activate")}
          >
            Activate Subscription
          </Button>
        )}

        {/* ACTIVE Controls */}
        {status === SubscriptionStatus.ACTIVE && (
          <>
            <Button
              variant="default"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("extend", "Extend 30 Days")}
            >
              {loadingAction === "Extend 30 Days" ? "Extending…" : "Extend 30 Days"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => setActiveModal("past-due")}
            >
              Mark Past Due
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => setActiveModal("suspend")}
            >
              Suspend
            </Button>
          </>
        )}

        {/* PAST_DUE Controls */}
        {status === SubscriptionStatus.PAST_DUE && (
          <>
            <Button
              variant="default"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => setActiveModal("reactivate")}
            >
              Mark Paid / Reactivate
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("extend", "Extend 30 Days")}
            >
              {loadingAction === "Extend 30 Days" ? "Extending…" : "Extend 30 Days"}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => setActiveModal("suspend")}
            >
              Suspend
            </Button>
          </>
        )}

        {/* SUSPENDED Controls */}
        {status === SubscriptionStatus.SUSPENDED && (
          <Button
            variant="default"
            size="sm"
            disabled={loadingAction !== null}
            onClick={() => setActiveModal("reactivate")}
          >
            Reactivate Subscription
          </Button>
        )}

        {/* EXPIRED Controls */}
        {status === SubscriptionStatus.EXPIRED && (
          <>
            <Button
              variant="default"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => setActiveModal("reactivate")}
            >
              Reactivate Subscription
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("extend", "Extend 30 Days")}
            >
              {loadingAction === "Extend 30 Days" ? "Extending…" : "Extend 30 Days"}
            </Button>
          </>
        )}

        {/* Edit Dates (Available for all statuses) */}
        <Button
          variant="secondary"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => setActiveModal("edit-dates")}
        >
          Edit Dates
        </Button>
      </div>

      {/* CONFIRMATION DIALOGS */}

      {/* Activate Subscription Modal */}
      <Dialog open={activeModal === "activate"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Activate Subscription</DialogTitle>
            <DialogDescription className="pt-2 text-muted-foreground">
              Activate the Growth subscription for this organization?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setActiveModal(null)} disabled={loadingAction !== null}>
              Cancel
            </Button>
            <Button
              variant="default"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("activate", "Subscription Activated")}
            >
              {loadingAction ? "Activating…" : "Confirm Activation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Past Due Modal */}
      <Dialog open={activeModal === "past-due"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Subscription Past Due</DialogTitle>
            <DialogDescription className="pt-2 text-muted-foreground">
              Mark this organization&apos;s subscription as past due?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setActiveModal(null)} disabled={loadingAction !== null}>
              Cancel
            </Button>
            <Button
              variant="default"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("past-due", "Marked Past Due")}
            >
              {loadingAction ? "Updating…" : "Confirm Past Due"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend Modal */}
      <Dialog open={activeModal === "suspend"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Suspend Organization</DialogTitle>
            <DialogDescription className="pt-2 text-muted-foreground leading-relaxed">
              Are you sure you want to suspend this organization? No data will be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setActiveModal(null)} disabled={loadingAction !== null}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("suspend", "Suspended")}
            >
              {loadingAction ? "Suspending…" : "Confirm Suspension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reactivate Modal */}
      <Dialog open={activeModal === "reactivate"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reactivate Subscription</DialogTitle>
            <DialogDescription className="pt-2 text-muted-foreground">
              {status === SubscriptionStatus.PAST_DUE
                ? "Mark subscription as paid and reactivate organization?"
                : "Reactivate this organization&apos;s subscription?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setActiveModal(null)} disabled={loadingAction !== null}>
              Cancel
            </Button>
            <Button
              variant="default"
              disabled={loadingAction !== null}
              onClick={() => executeEndpoint("reactivate", "Reactivated")}
            >
              {loadingAction ? "Reactivating…" : "Confirm Reactivation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dates Modal */}
      <Dialog open={activeModal === "edit-dates"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Subscription Dates</DialogTitle>
            <DialogDescription>
              Manually adjust subscription lifecycle dates. Editing dates will not change the organization&apos;s subscription status.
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
              <Button variant="outline" type="button" onClick={() => setActiveModal(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loadingAction !== null}>
                {loadingAction ? "Saving…" : "Save Dates"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

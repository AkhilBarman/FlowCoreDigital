import { CreditCard, Calendar, CheckCircle2, Clock, AlertTriangle, XCircle, ShieldAlert } from "lucide-react";
import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { evaluateSubscriptionStatus } from "@/lib/subscription";

export interface ClientSubscriptionCardProps {
  organization: {
    id: string;
    name: string;
    subscriptionPlan: SubscriptionPlan;
    subscriptionStatus: SubscriptionStatus;
    subscriptionStartedAt?: Date | string | null;
    subscriptionExpiresAt?: Date | string | null;
    paymentDueAt?: Date | string | null;
    pastDueSince?: Date | string | null;
    suspendedAt?: Date | string | null;
  };
}

export function ClientSubscriptionCard({ organization }: ClientSubscriptionCardProps) {
  const evaluation = evaluateSubscriptionStatus(organization);

  function formatDate(d?: Date | string | null) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function getStatusBadge(status: SubscriptionStatus) {
    switch (status) {
      case SubscriptionStatus.ACTIVE:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
            <CheckCircle2 className="size-3.5 shrink-0" />
            Active
          </span>
        );
      case SubscriptionStatus.TRIAL:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20">
            <Clock className="size-3.5 shrink-0" />
            Trial
          </span>
        );
      case SubscriptionStatus.PAST_DUE:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400 ring-1 ring-orange-500/20">
            <AlertTriangle className="size-3.5 shrink-0" />
            Past Due
          </span>
        );
      case SubscriptionStatus.SUSPENDED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20">
            <ShieldAlert className="size-3.5 shrink-0" />
            Suspended
          </span>
        );
      case SubscriptionStatus.EXPIRED:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-3 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 ring-1 ring-zinc-500/20">
            <XCircle className="size-3.5 shrink-0" />
            Expired
          </span>
        );
      default:
        return <span className="text-xs font-semibold">{status}</span>;
    }
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-1 delay-100 duration-200 rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6 shadow-sm backdrop-blur-md w-full min-w-0">
      <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 w-full">
        <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
          <CreditCard className="size-5" />
        </div>

        <div className="min-w-0 flex-1 space-y-4 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-foreground">Subscription Details</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Your workspace subscription plan and renewal information.
              </p>
            </div>
            <div>{getStatusBadge(organization.subscriptionStatus)}</div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 pt-1">
            <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
              <span className="text-xs text-muted-foreground">Current Plan</span>
              <div className="text-sm font-semibold text-foreground">Growth</div>
              <div className="text-xs text-muted-foreground">$39 / month</div>
            </div>

            <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
              <span className="text-xs text-muted-foreground">Subscription Expiry</span>
              <div className="text-sm font-semibold text-foreground">
                {formatDate(organization.subscriptionExpiresAt)}
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="size-3" />
                {evaluation.isInGracePeriod ? (
                  <span className="text-amber-500 font-medium">In Grace Period ({evaluation.daysRemainingInGracePeriod}d left)</span>
                ) : (
                  "Renewal Date"
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
              <span className="text-xs text-muted-foreground">Payment Due</span>
              <div className="text-sm font-semibold text-foreground">
                {formatDate(organization.paymentDueAt)}
              </div>
              <div className="text-xs text-muted-foreground">Billing Period</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

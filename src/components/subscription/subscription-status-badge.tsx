import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { SubscriptionStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  SubscriptionStatus,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  [SubscriptionStatus.ACTIVE]: {
    label: "Active",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
    icon: CheckCircle2,
  },
  [SubscriptionStatus.TRIAL]: {
    label: "Trial",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
    icon: Clock,
  },
  [SubscriptionStatus.PAST_DUE]: {
    label: "Past Due",
    className:
      "bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20",
    icon: AlertTriangle,
  },
  [SubscriptionStatus.SUSPENDED]: {
    label: "Suspended",
    className:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20",
    icon: ShieldAlert,
  },
  [SubscriptionStatus.EXPIRED]: {
    label: "Expired",
    className:
      "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20",
    icon: XCircle,
  },
};

export function SubscriptionStatusBadge({
  status,
  size = "default",
  className,
}: {
  status: SubscriptionStatus;
  size?: "sm" | "default";
  className?: string;
}) {
  const config = STATUS_CONFIG[status];
  if (!config) {
    return <span className="text-xs font-semibold">{status}</span>;
  }

  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold ring-1",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        config.className,
        className
      )}
    >
      <Icon className={cn("shrink-0", size === "sm" ? "size-3" : "size-3.5")} />
      {config.label}
    </span>
  );
}

export function businessTypeLabel(
  businessType: "Gym" | "Fitness_Studio" | "General" | string | null | undefined
): string {
  if (businessType === "Fitness_Studio") return "Fitness Studio";
  if (businessType === "Gym") return "Gym";
  return "General";
}

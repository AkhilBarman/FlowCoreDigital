import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";

export const GRACE_PERIOD_DAYS = 5;
export const GRACE_PERIOD_MS = GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000;

export interface SubscriptionOrgInput {
  subscriptionPlan?: SubscriptionPlan | string | null;
  subscriptionStatus?: SubscriptionStatus | string | null;
  subscriptionStartedAt?: Date | string | null;
  subscriptionExpiresAt?: Date | string | null;
  paymentDueAt?: Date | string | null;
  pastDueSince?: Date | string | null;
  suspendedAt?: Date | string | null;
}

export interface SubscriptionEvaluation {
  status: SubscriptionStatus;
  plan: SubscriptionPlan;
  isAccessAllowed: boolean;
  isInGracePeriod: boolean;
  gracePeriodEndsAt: Date | null;
  daysRemainingInGracePeriod: number | null;
  reason: string;
}

function parseDate(val?: Date | string | null): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateString(d: Date): string {
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Pure server-side evaluation of an organization's subscription status.
 *
 * Statuses and dates remain separate concepts:
 * - Having dates on a TRIAL org does NOT automatically change status to ACTIVE.
 * - Editing dates alone does NOT automatically change status.
 *
 * Evaluation Reasons:
 * - TRIAL: "Trial period is currently active. Activate the subscription when the client begins their paid plan."
 * - ACTIVE: "Subscription is active until [formatted expiry date]."
 * - PAST_DUE: "Payment is overdue. The subscription has been marked as past due since [formatted date]."
 * - SUSPENDED: "This organization's subscription is currently suspended. Access enforcement will be added in Part 3."
 * - EXPIRED: "This subscription expired on [formatted expiry date]. Reactivate or extend the subscription to continue."
 */
export function evaluateSubscriptionStatus(
  org: SubscriptionOrgInput,
  referenceDateInput?: Date | string
): SubscriptionEvaluation {
  const now = parseDate(referenceDateInput) ?? new Date();

  const plan = (org.subscriptionPlan as SubscriptionPlan) ?? SubscriptionPlan.GROWTH;
  const status = (org.subscriptionStatus as SubscriptionStatus) ?? SubscriptionStatus.TRIAL;

  const subscriptionExpiresAt = parseDate(org.subscriptionExpiresAt);
  const pastDueSince = parseDate(org.pastDueSince);

  if (status === SubscriptionStatus.SUSPENDED) {
    return {
      status,
      plan,
      isAccessAllowed: false,
      isInGracePeriod: false,
      gracePeriodEndsAt: null,
      daysRemainingInGracePeriod: null,
      reason: "This organization's subscription is currently suspended. Access enforcement will be added in Part 3.",
    };
  }

  if (status === SubscriptionStatus.TRIAL) {
    return {
      status,
      plan,
      isAccessAllowed: true,
      isInGracePeriod: false,
      gracePeriodEndsAt: null,
      daysRemainingInGracePeriod: null,
      reason: "Trial period is currently active. Activate the subscription when the client begins their paid plan.",
    };
  }

  if (status === SubscriptionStatus.ACTIVE) {
    const formattedExpiry = subscriptionExpiresAt ? formatDateString(subscriptionExpiresAt) : null;
    const reasonText = formattedExpiry
      ? `Subscription is active until ${formattedExpiry}.`
      : "Subscription is active.";

    if (!subscriptionExpiresAt || now.getTime() <= subscriptionExpiresAt.getTime()) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: false,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: null,
        reason: reasonText,
      };
    }

    // Active status but past subscriptionExpiresAt -> Evaluate 5-day grace period
    const gracePeriodEndsAt = new Date(subscriptionExpiresAt.getTime() + GRACE_PERIOD_MS);
    if (now.getTime() <= gracePeriodEndsAt.getTime()) {
      const msRemaining = gracePeriodEndsAt.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: daysRemaining,
        reason: `Subscription period ended on ${formattedExpiry} but organization is within the 5-day grace period.`,
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: `Subscription period ended on ${formattedExpiry} and the 5-day grace period has expired.`,
      };
    }
  }

  if (status === SubscriptionStatus.PAST_DUE) {
    const formattedPastDue = pastDueSince ? formatDateString(pastDueSince) : null;
    const reasonText = formattedPastDue
      ? `Payment is overdue. The subscription has been marked as past due since ${formattedPastDue}.`
      : "Payment is overdue. The subscription has been marked as past due.";

    const baseDate = pastDueSince ?? subscriptionExpiresAt;
    if (!baseDate) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: GRACE_PERIOD_DAYS,
        reason: reasonText,
      };
    }

    const gracePeriodEndsAt = new Date(baseDate.getTime() + GRACE_PERIOD_MS);
    if (now.getTime() <= gracePeriodEndsAt.getTime()) {
      const msRemaining = gracePeriodEndsAt.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: daysRemaining,
        reason: reasonText,
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: reasonText,
      };
    }
  }

  if (status === SubscriptionStatus.EXPIRED) {
    const formattedExpiry = subscriptionExpiresAt ? formatDateString(subscriptionExpiresAt) : null;
    const reasonText = formattedExpiry
      ? `This subscription expired on ${formattedExpiry}. Reactivate or extend the subscription to continue.`
      : "This subscription has expired. Reactivate or extend the subscription to continue.";

    const baseDate = subscriptionExpiresAt ?? parseDate(org.paymentDueAt);
    if (!baseDate) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: GRACE_PERIOD_DAYS,
        reason: reasonText,
      };
    }

    const gracePeriodEndsAt = new Date(baseDate.getTime() + GRACE_PERIOD_MS);
    if (now.getTime() <= gracePeriodEndsAt.getTime()) {
      const msRemaining = gracePeriodEndsAt.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: daysRemaining,
        reason: reasonText,
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: reasonText,
      };
    }
  }

  return {
    status,
    plan,
    isAccessAllowed: true,
    isInGracePeriod: false,
    gracePeriodEndsAt: null,
    daysRemainingInGracePeriod: null,
    reason: "Subscription evaluated successfully.",
  };
}

export function getSubscriptionAccess(
  org: SubscriptionOrgInput,
  referenceDateInput?: Date | string
): SubscriptionEvaluation {
  return evaluateSubscriptionStatus(org, referenceDateInput);
}

export function isSubscriptionActive(
  org: SubscriptionOrgInput,
  referenceDateInput?: Date | string
): boolean {
  return evaluateSubscriptionStatus(org, referenceDateInput).isAccessAllowed;
}

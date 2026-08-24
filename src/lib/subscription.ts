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

/**
 * Pure server-side evaluation of an organization's subscription status.
 *
 * Rules:
 * - TRIAL: Allowed while subscription/trial period is valid (or within 5-day grace period if expired).
 * - ACTIVE: Allowed while subscription is valid (or within 5-day grace period if expired).
 * - PAST_DUE: Allowed during 5-day grace period from pastDueSince / paymentDueAt.
 * - SUSPENDED: Not eligible for normal organization access.
 * - EXPIRED: Allowed during 5-day grace period from subscriptionExpiresAt / paymentDueAt. Not allowed after.
 *
 * Idempotent, side-effect free, uses server-side Date math.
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
  const paymentDueAt = parseDate(org.paymentDueAt);

  if (status === SubscriptionStatus.SUSPENDED) {
    return {
      status,
      plan,
      isAccessAllowed: false,
      isInGracePeriod: false,
      gracePeriodEndsAt: null,
      daysRemainingInGracePeriod: null,
      reason: "Organization subscription is suspended.",
    };
  }

  if (status === SubscriptionStatus.ACTIVE) {
    if (!subscriptionExpiresAt || now.getTime() <= subscriptionExpiresAt.getTime()) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: false,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: null,
        reason: "Subscription is active.",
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
        reason: "Subscription period has ended but organization is within the 5-day grace period.",
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: "Subscription period has ended and the 5-day grace period has expired.",
      };
    }
  }

  if (status === SubscriptionStatus.TRIAL) {
    if (!subscriptionExpiresAt || now.getTime() <= subscriptionExpiresAt.getTime()) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: false,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: null,
        reason: "Trial period is active.",
      };
    }

    // Trial expired -> check 5-day grace period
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
        reason: "Trial period has ended but organization is within the 5-day grace period.",
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: "Trial period has ended and the 5-day grace period has expired.",
      };
    }
  }

  if (status === SubscriptionStatus.PAST_DUE) {
    const baseDate = pastDueSince ?? paymentDueAt ?? subscriptionExpiresAt;
    if (!baseDate) {
      // If no pastDue timestamp set, default to within grace period
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: GRACE_PERIOD_DAYS,
        reason: "Subscription is past due and currently within the 5-day grace period.",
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
        reason: "Subscription is past due but organization is within the 5-day grace period.",
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: "Subscription is past due and the 5-day grace period has expired.",
      };
    }
  }

  if (status === SubscriptionStatus.EXPIRED) {
    const baseDate = subscriptionExpiresAt ?? paymentDueAt;
    if (!baseDate) {
      return {
        status,
        plan,
        isAccessAllowed: true,
        isInGracePeriod: true,
        gracePeriodEndsAt: null,
        daysRemainingInGracePeriod: GRACE_PERIOD_DAYS,
        reason: "Subscription is expired and currently within the 5-day grace period.",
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
        reason: "Subscription is expired but organization is within the 5-day grace period.",
      };
    } else {
      return {
        status,
        plan,
        isAccessAllowed: false,
        isInGracePeriod: false,
        gracePeriodEndsAt,
        daysRemainingInGracePeriod: 0,
        reason: "Subscription is expired and the 5-day grace period has expired.",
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

/**
 * Reusable helper to get detailed subscription access information for an organization.
 */
export function getSubscriptionAccess(
  org: SubscriptionOrgInput,
  referenceDateInput?: Date | string
): SubscriptionEvaluation {
  return evaluateSubscriptionStatus(org, referenceDateInput);
}

/**
 * Reusable helper to check if an organization's subscription access is currently allowed.
 */
export function isSubscriptionActive(
  org: SubscriptionOrgInput,
  referenceDateInput?: Date | string
): boolean {
  return evaluateSubscriptionStatus(org, referenceDateInput).isAccessAllowed;
}

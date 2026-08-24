import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import {
  evaluateSubscriptionStatus,
  getSubscriptionAccess,
  isSubscriptionActive,
  GRACE_PERIOD_DAYS,
} from "../subscription";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export function runSubscriptionTests() {
  console.log("Running Subscription System Tests...");

  const baseNow = new Date("2026-08-25T12:00:00Z");

  // 1. TRIAL (Active trial with no expiration date or future expiration date)
  {
    const trialOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.TRIAL,
      subscriptionExpiresAt: new Date("2026-08-30T12:00:00Z"),
    };
    const evalResult = evaluateSubscriptionStatus(trialOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.TRIAL, "TRIAL status match");
    assert(evalResult.isAccessAllowed === true, "TRIAL allows access");
    assert(evalResult.isInGracePeriod === false, "TRIAL not in grace period");
    assert(isSubscriptionActive(trialOrg, baseNow) === true, "isSubscriptionActive returns true for TRIAL");
    console.log("✓ TRIAL active test passed");
  }

  // 2. ACTIVE (Valid active subscription)
  {
    const activeOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      subscriptionExpiresAt: new Date("2026-09-01T00:00:00Z"),
    };
    const evalResult = evaluateSubscriptionStatus(activeOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.ACTIVE, "ACTIVE status match");
    assert(evalResult.isAccessAllowed === true, "ACTIVE allows access");
    assert(evalResult.isInGracePeriod === false, "ACTIVE not in grace period");
    assert(isSubscriptionActive(activeOrg, baseNow) === true, "isSubscriptionActive returns true for ACTIVE");
    console.log("✓ ACTIVE test passed");
  }

  // 3. PAST_DUE within 5-day grace period
  {
    // pastDueSince = 2 days ago (2026-08-23)
    const pastDueSince = new Date("2026-08-23T12:00:00Z");
    const pastDueOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.PAST_DUE,
      pastDueSince,
    };
    const evalResult = evaluateSubscriptionStatus(pastDueOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.PAST_DUE, "PAST_DUE status match");
    assert(evalResult.isAccessAllowed === true, "PAST_DUE within grace period allows access");
    assert(evalResult.isInGracePeriod === true, "PAST_DUE within grace period is in grace period");
    assert(evalResult.daysRemainingInGracePeriod === 3, "PAST_DUE 3 days remaining in grace period");
    console.log("✓ PAST_DUE within grace period test passed");
  }

  // 4. PAST_DUE outside 5-day grace period
  {
    // pastDueSince = 6 days ago (2026-08-19)
    const pastDueSince = new Date("2026-08-19T12:00:00Z");
    const pastDueOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.PAST_DUE,
      pastDueSince,
    };
    const evalResult = evaluateSubscriptionStatus(pastDueOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.PAST_DUE, "PAST_DUE status match");
    assert(evalResult.isAccessAllowed === false, "PAST_DUE outside grace period denies access");
    assert(evalResult.isInGracePeriod === false, "PAST_DUE outside grace period is not in grace period");
    assert(evalResult.daysRemainingInGracePeriod === 0, "PAST_DUE outside grace period 0 days remaining");
    console.log("✓ PAST_DUE outside grace period test passed");
  }

  // 5. EXPIRED within 5-day grace period
  {
    // subscriptionExpiresAt = 2 days ago (2026-08-23)
    const subscriptionExpiresAt = new Date("2026-08-23T12:00:00Z");
    const expiredOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.EXPIRED,
      subscriptionExpiresAt,
    };
    const evalResult = evaluateSubscriptionStatus(expiredOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.EXPIRED, "EXPIRED status match");
    assert(evalResult.isAccessAllowed === true, "EXPIRED within grace period allows access");
    assert(evalResult.isInGracePeriod === true, "EXPIRED within grace period is in grace period");
    assert(evalResult.daysRemainingInGracePeriod === 3, "EXPIRED 3 days remaining in grace period");
    console.log("✓ EXPIRED within grace period test passed");
  }

  // 6. EXPIRED outside 5-day grace period
  {
    // subscriptionExpiresAt = 6 days ago (2026-08-19)
    const subscriptionExpiresAt = new Date("2026-08-19T12:00:00Z");
    const expiredOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.EXPIRED,
      subscriptionExpiresAt,
    };
    const evalResult = evaluateSubscriptionStatus(expiredOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.EXPIRED, "EXPIRED status match");
    assert(evalResult.isAccessAllowed === false, "EXPIRED outside grace period denies access");
    assert(evalResult.isInGracePeriod === false, "EXPIRED outside grace period is not in grace period");
    assert(evalResult.daysRemainingInGracePeriod === 0, "EXPIRED outside grace period 0 days remaining");
    console.log("✓ EXPIRED outside grace period test passed");
  }

  // 7. SUSPENDED
  {
    const suspendedOrg = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.SUSPENDED,
      suspendedAt: new Date("2026-08-01T00:00:00Z"),
    };
    const evalResult = evaluateSubscriptionStatus(suspendedOrg, baseNow);
    assert(evalResult.status === SubscriptionStatus.SUSPENDED, "SUSPENDED status match");
    assert(evalResult.isAccessAllowed === false, "SUSPENDED denies access");
    assert(evalResult.isInGracePeriod === false, "SUSPENDED not in grace period");
    assert(isSubscriptionActive(suspendedOrg, baseNow) === false, "isSubscriptionActive returns false for SUSPENDED");
    console.log("✓ SUSPENDED test passed");
  }

  // 8. IDEMPOTENCY check
  {
    const org = {
      subscriptionPlan: SubscriptionPlan.GROWTH,
      subscriptionStatus: SubscriptionStatus.PAST_DUE,
      pastDueSince: new Date("2026-08-23T12:00:00Z"),
    };
    const eval1 = evaluateSubscriptionStatus(org, baseNow);
    const eval2 = evaluateSubscriptionStatus(org, baseNow);
    assert(JSON.stringify(eval1) === JSON.stringify(eval2), "Evaluation is idempotent");
    console.log("✓ Idempotency test passed");
  }

  console.log("ALL SUBSCRIPTION SYSTEM TESTS PASSED SUCCESSFULLY! 🎉");
}

if (require.main === module) {
  runSubscriptionTests();
}

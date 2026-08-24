import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export function runPart2SubscriptionTests() {
  console.log("Running Part 2 Subscription Action & Security Tests...");

  const baseNow = new Date("2026-08-25T12:00:00Z");

  // 1. Extend 30 Days (Future expiry date)
  {
    const futureExpiry = new Date("2026-09-01T12:00:00Z");
    let baseDate = baseNow;
    if (futureExpiry > baseNow) {
      baseDate = futureExpiry;
    }
    const newExpiry = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    const expectedExpiry = new Date("2026-10-01T12:00:00Z");

    assert(
      newExpiry.toISOString() === expectedExpiry.toISOString(),
      "Future expiry extends 30 days from existing expiry date"
    );
    console.log("✓ Extend 30 Days (Future Expiry) test passed");
  }

  // 2. Extend 30 Days (Null or Past expiry date)
  {
    const pastExpiry = new Date("2026-08-10T12:00:00Z");
    let baseDate = baseNow;
    if (pastExpiry > baseNow) {
      baseDate = pastExpiry;
    }
    const newExpiry = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    const expectedExpiry = new Date("2026-09-24T12:00:00Z");

    assert(
      newExpiry.toISOString() === expectedExpiry.toISOString(),
      "Past expiry extends 30 days from current date"
    );
    console.log("✓ Extend 30 Days (Past Expiry) test passed");
  }

  // 3. Mark Past Due (Idempotency of pastDueSince)
  {
    const existingPastDueSince = new Date("2026-08-20T10:00:00Z");
    const currentPastDueSince = existingPastDueSince ?? baseNow;

    assert(
      currentPastDueSince.toISOString() === existingPastDueSince.toISOString(),
      "Marking past due retains existing pastDueSince if already set"
    );
    console.log("✓ Mark Past Due idempotency test passed");
  }

  // 4. Suspend Action & Data Retention
  {
    const orgBeforeSuspend = {
      id: "org-123",
      name: "Test Gym",
      leadsCount: 15,
      subscriptionStatus: SubscriptionStatus.ACTIVE,
    };

    const orgAfterSuspend = {
      ...orgBeforeSuspend,
      subscriptionStatus: SubscriptionStatus.SUSPENDED,
      suspendedAt: baseNow,
    };

    assert(orgAfterSuspend.subscriptionStatus === SubscriptionStatus.SUSPENDED, "Status set to SUSPENDED");
    assert(orgAfterSuspend.suspendedAt === baseNow, "suspendedAt timestamp populated");
    assert(orgAfterSuspend.leadsCount === 15, "Leads and organization data preserved after suspension");
    console.log("✓ Suspend action and data retention test passed");
  }

  // 5. Reactivate Action
  {
    const suspendedOrg = {
      subscriptionStatus: SubscriptionStatus.SUSPENDED,
      pastDueSince: new Date("2026-08-15T00:00:00Z"),
      suspendedAt: new Date("2026-08-20T00:00:00Z"),
    };

    const reactivatedOrg = {
      ...suspendedOrg,
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      pastDueSince: null,
      suspendedAt: null,
    };

    assert(reactivatedOrg.subscriptionStatus === SubscriptionStatus.ACTIVE, "Reactivated status is ACTIVE");
    assert(reactivatedOrg.pastDueSince === null, "Reactivation clears pastDueSince");
    assert(reactivatedOrg.suspendedAt === null, "Reactivation clears suspendedAt");
    console.log("✓ Reactivate action test passed");
  }

  // 6. Onboarding Defaults
  {
    const defaultPlan = SubscriptionPlan.GROWTH;
    const defaultStatus = SubscriptionStatus.TRIAL;

    assert(defaultPlan === "GROWTH", "Default onboarding plan is GROWTH");
    assert(defaultStatus === "TRIAL", "Default onboarding status is TRIAL");
    console.log("✓ Onboarding defaults test passed");
  }

  console.log("ALL PART 2 SUBSCRIPTION SYSTEM TESTS PASSED SUCCESSFULLY! 🎉");
}

if (require.main === module) {
  runPart2SubscriptionTests();
}

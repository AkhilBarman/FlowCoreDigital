import { runSubscriptionTests } from "../src/lib/__tests__/subscription.test";
import { runPart2SubscriptionTests } from "../src/lib/__tests__/subscription-part2.test";

async function main() {
  console.log("Running Full Subscription Verification Suite...");
  runSubscriptionTests();
  runPart2SubscriptionTests();
  console.log("Full Verification Suite Complete! All Part 1 and Part 2 checks passed.");
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});

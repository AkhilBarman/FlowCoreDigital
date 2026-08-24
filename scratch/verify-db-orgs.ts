import { prisma } from "../src/lib/prisma";
import { evaluateSubscriptionStatus } from "../src/lib/subscription";

async function main() {
  console.log("Verifying existing organizations in database...");
  const orgs = await prisma.organization.findMany();
  console.log(`Found ${orgs.length} existing organization(s):`);
  for (const org of orgs) {
    const evaluation = evaluateSubscriptionStatus(org);
    console.log(`- Org ID: ${org.id}, Name: "${org.name}", Plan: ${org.subscriptionPlan}, Status: ${org.subscriptionStatus}, Access Allowed: ${evaluation.isAccessAllowed}`);
  }
  console.log("Database organization verification complete!");
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("DB Verification Error:", err);
  process.exit(1);
});

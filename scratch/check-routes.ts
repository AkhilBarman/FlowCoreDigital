import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Checking DB Connection & Organizations...");
  const orgCount = await prisma.organization.count();
  const userCount = await prisma.user.count();
  console.log(`Found ${orgCount} organizations and ${userCount} users.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

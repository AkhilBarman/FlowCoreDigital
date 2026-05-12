import { clerkClient } from "@clerk/nextjs/server";

export type FlowcorePublicRole = "super_admin" | "client";

/**
 * Mirrors FlowCore role into Clerk publicMetadata so Edge middleware can read
 * it from the session JWT (alongside server-side Prisma checks).
 */
export async function mirrorFlowcoreClaimsToClerk(
  clerkUserId: string,
  opts: {
    flowcoreRole: FlowcorePublicRole;
    organizationId: string | null;
  },
): Promise<void> {
  try {
    const client = await clerkClient();
    await client.users.updateUser(clerkUserId, {
      publicMetadata: {
        flowcoreRole: opts.flowcoreRole,
        flowcoreOrganizationId: opts.organizationId,
      },
    });
  } catch (e) {
    console.error("[flowcore] Clerk publicMetadata sync failed:", e);
  }
}

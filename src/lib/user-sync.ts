import { cache } from "react";
import { after } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { OrganizationRole, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getClerkEmailsForMatching,
  isSuperAdminClerkUser,
  isSuperAdminEmail,
} from "@/lib/rbac";
import { findOrganizationForEmails } from "@/lib/org-membership";
import { mirrorFlowcoreClaimsToClerk } from "@/lib/clerk-claims-sync";

export type AppUser = {
  id: string;
  clerkUserId: string;
  email: string;
  name: string | null;
  role: UserRole;
  organizationId: string | null;
  organizationRole: OrganizationRole | null;
};

const appUserSelect = {
  id: true,
  clerkUserId: true,
  email: true,
  name: true,
  role: true,
  organizationId: true,
  organizationRole: true,
} as const;

/** One Clerk Backend API fetch per request (layout + pages reuse this). */
const getCachedClerkUser = cache(async () => currentUser());

/** One auth() resolution per request. */
const getCachedAuth = cache(async () => auth());

function scheduleMetadataMirror(
  userId: string,
  flowcoreRole: "super_admin" | "client",
  organizationId: string | null,
) {
  after(() => {
    void mirrorFlowcoreClaimsToClerk(userId, {
      flowcoreRole,
      organizationId,
    });
  });
}

export const syncAppUser = cache(async (): Promise<AppUser | null> => {
  const { userId } = await getCachedAuth();
  if (!userId) return null;

  const [clerkUser, existing] = await Promise.all([
    getCachedClerkUser(),
    prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: appUserSelect,
    }),
  ]);

  if (!clerkUser) return null;

  const primaryEmail =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress;

  if (!primaryEmail) return null;

  const matchEmails = getClerkEmailsForMatching(clerkUser);
  const emailsForOrg =
    matchEmails.length > 0 ? matchEmails : [primaryEmail];

  const superAdmin =
    isSuperAdminClerkUser(clerkUser) ||
    emailsForOrg.some((e) => isSuperAdminEmail(e));

  const name = clerkUser.fullName ?? clerkUser.username ?? null;
  let organizationId: string | null = null;
  let organizationRole: OrganizationRole | null = null;
  let role: UserRole = UserRole.CLIENT;

  if (superAdmin) {
    role = UserRole.SUPER_ADMIN;
    organizationId = null;
    organizationRole = null;
  } else if (existing?.organizationId) {
    organizationId = existing.organizationId;
    organizationRole = existing.organizationRole;
  } else {
    const org = await findOrganizationForEmails(emailsForOrg);
    organizationId = org?.id ?? null;
    if (org && organizationId) {
      const lower = emailsForOrg.map((e) => e.trim().toLowerCase());
      const owner = org.ownerEmail.trim().toLowerCase();
      organizationRole = lower.some((e) => e === owner)
        ? OrganizationRole.OWNER
        : OrganizationRole.MEMBER;
    }
  }

  const nextRole = superAdmin ? "super_admin" : "client";
  const nextOrgId = superAdmin ? null : organizationId;

  const pm = clerkUser.publicMetadata as {
    flowcoreRole?: unknown;
    flowcoreOrganizationId?: unknown;
  } | null;

  const metadataUnchanged =
    pm?.flowcoreRole === nextRole &&
    (pm?.flowcoreOrganizationId ?? null) === (nextOrgId ?? null);

  if (
    existing &&
    existing.email === primaryEmail &&
    existing.name === name &&
    existing.role === role &&
    existing.organizationId === organizationId &&
    existing.organizationRole === organizationRole
  ) {
    if (!metadataUnchanged) {
      scheduleMetadataMirror(userId, nextRole, nextOrgId);
    }
    return existing;
  }

  const user = await prisma.user.upsert({
    where: { clerkUserId: userId },
    create: {
      clerkUserId: userId,
      email: primaryEmail,
      name,
      role,
      organizationId,
      organizationRole,
    },
    update: {
      email: primaryEmail,
      name,
      role,
      organizationId: superAdmin ? null : organizationId,
      organizationRole: superAdmin ? null : organizationRole,
    },
    select: appUserSelect,
  });

  if (!metadataUnchanged) {
    scheduleMetadataMirror(userId, nextRole, nextOrgId);
  }

  return user;
});

export async function requireAppUser(): Promise<AppUser> {
  const user = await syncAppUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export async function requireOrgUser(): Promise<
  AppUser & { organizationId: string }
> {
  const user = await requireAppUser();
  if (!user.organizationId) {
    throw new Error("No organization");
  }
  return user as AppUser & { organizationId: string };
}

export async function requireSuperAdmin(): Promise<AppUser> {
  const user = await requireAppUser();
  const clerkUser = await getCachedClerkUser();

  if (clerkUser) {
    const emails = getClerkEmailsForMatching(clerkUser);
    const clerkIsAdmin =
      isSuperAdminClerkUser(clerkUser) ||
      emails.some((e) => isSuperAdminEmail(e));

    if (clerkIsAdmin) {
      if (
        user.role !== UserRole.SUPER_ADMIN ||
        user.organizationId !== null ||
        user.organizationRole !== null
      ) {
        return prisma.user.update({
          where: { id: user.id },
          data: {
            role: UserRole.SUPER_ADMIN,
            organizationId: null,
            organizationRole: null,
          },
          select: appUserSelect,
        });
      }
      return user;
    }
  }

  if (user.role === UserRole.SUPER_ADMIN) {
    return user;
  }

  throw new Error("Forbidden");
}

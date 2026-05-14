import type { Organization } from "@prisma/client";
import { OrganizationRole, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSuperAdminEmails } from "@/lib/rbac";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Minimal org row for tenant resolution (smaller DB read than full Organization). */
export type OrgMatchRow = { id: string; ownerEmail: string };

export async function findOrganizationForEmails(
  emails: string[],
): Promise<OrgMatchRow | null> {
  const lower = [...new Set(emails.map((e) => normalizeEmail(e)).filter(Boolean))];
  if (lower.length === 0) return null;

  return prisma.organization.findFirst({
    where: {
      OR: [
        ...lower.map((e) => ({
          ownerEmail: { equals: e, mode: "insensitive" as const },
        })),
        { allowedEmails: { hasSome: lower } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, ownerEmail: true },
  });
}

/**
 * After an organization is created or membership emails change, attach existing
 * Prisma users whose email matches owner or allowed list (skips super-admin emails).
 */
export async function linkExistingUsersToOrganization(
  org: Organization,
): Promise<void> {
  const owner = normalizeEmail(org.ownerEmail);
  const allow = org.allowedEmails.map((e) => normalizeEmail(e));
  const superSet = new Set(getSuperAdminEmails());

  const candidates = await prisma.user.findMany({
    where: {
      OR: [
        { email: { equals: owner, mode: "insensitive" as const } },
        ...allow.map((e) => ({
          email: { equals: e, mode: "insensitive" as const },
        })),
      ],
    },
  });

  for (const u of candidates) {
    const em = normalizeEmail(u.email);
    if (superSet.has(em)) continue;

    const isOwner = em === owner;
    await prisma.user.update({
      where: { id: u.id },
      data: {
        organizationId: org.id,
        role: UserRole.CLIENT,
        organizationRole: isOwner
          ? OrganizationRole.OWNER
          : OrganizationRole.MEMBER,
      },
    });
  }
}

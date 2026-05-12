function parseEmailList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getSuperAdminEmails(): string[] {
  return parseEmailList(process.env.FLOWCORE_SUPER_ADMIN_EMAILS);
}

export function isSuperAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return getSuperAdminEmails().includes(email.toLowerCase());
}

/** Any verified email on the Clerk user can match the allowlist (OAuth primary can differ). */
export function isSuperAdminClerkUser(clerkUser: {
  emailAddresses: { emailAddress: string }[];
}): boolean {
  const allow = new Set(getSuperAdminEmails());
  if (allow.size === 0) return false;
  return clerkUser.emailAddresses.some((e) =>
    allow.has(e.emailAddress.toLowerCase()),
  );
}

const VERIFIED = "verified" as const;

/** Verified Clerk emails, or every address if none are marked verified (dev / edge cases). */
export function getClerkEmailsForMatching(clerkUser: {
  emailAddresses: {
    emailAddress: string;
    verification?: { status?: string | null } | null;
  }[];
}): string[] {
  const verified = clerkUser.emailAddresses
    .filter((e) => e.verification?.status === VERIFIED)
    .map((e) => e.emailAddress.trim())
    .filter(Boolean);

  if (verified.length > 0) return verified;

  return clerkUser.emailAddresses
    .map((e) => e.emailAddress.trim())
    .filter(Boolean);
}

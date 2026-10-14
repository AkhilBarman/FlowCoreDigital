# 🏛️ FlowCore Architecture Invariants & Security Rules

This document specifies the invariant architectural laws that MUST NOT be broken by any agent.

---

## 1. 🏢 Multi-Tenant Isolation Invariant
- **Rule:** FlowCore is a B2B SaaS platform serving distinct business organizations (e.g. gyms, fitness studios).
- **Enforcement:**
  - Every database query for `Lead`, `FollowUp`, `Report`, and `EmailIntegration` MUST include `where: { organizationId: user.organizationId }`.
  - The client dashboard routes (`/dashboard/*`) require `user.organizationId` to be non-null. If null, display onboarding guidance.
  - Organization slugs are unique and used for public integrations (`/api/intake`, `/api/webhook/leads`). Always validate `slug` against `prisma.organization.findUnique({ where: { slug } })`.

---

## 2. 🔐 Authentication & User Synchronization
- **Provider:** Clerk (`@clerk/nextjs`).
- **User Sync Pattern:**
  - When a user signs in, `syncAppUser()` in `src/lib/user-sync.ts` checks/upserts the local `User` record by `clerkUserId`.
  - It resolves their role: `SUPER_ADMIN` or `CLIENT`.
  - For `CLIENT`, it matches them to an `Organization` by checking `ownerEmail` or `allowedEmails`.
  - **Important:** Super Admins are redirected to `/admin` and must never be blocked by tenant subscription enforcement.

---

## 3. 📧 Email Integration & Network Invariants
- **Multi-Provider Architecture:**
  - **Google:** OAuth 2.0 (`/api/oauth/google/*`) with Gmail API.
  - **Microsoft:** OAuth 2.0 (`/api/oauth/microsoft/*`) with Microsoft Graph API `Mail.Send`.
  - **Universal SMTP:** Host, port, TLS/STARTTLS, user, password (`/api/email-integration/smtp/*`).
  - **Fallback:** System Resend (`RESEND_API_KEY`) if no tenant integration is configured.
- **SSRF Guard (`src/lib/smtp-ssrf-guard.ts`):**
  - All user-supplied SMTP hostnames and webhook URLs MUST pass `validateSmtpHostForSsrf()`.
  - Prevents connections to private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8), cloud metadata endpoints (169.254.169.254), link-local, and IPv6 loopback.
  - Port 25 is strictly prohibited (only ports 465, 587, 2525 allowed).
- **Credential Encryption (`src/lib/email-crypto.ts`):**
  - Symmetric encryption: AES-256-GCM.
  - Key: `ENCRYPTION_KEY` (32-byte hex string).
  - Initialization Vector (IV): 12-byte random IV per record.
  - Auth Tag: 16-byte authentication tag stored in `passwordTag`.
  - Never store or log plaintext credentials.

---

## 4. 💳 Subscription Lifecycle Invariant
- **Module:** `src/lib/subscription.ts`.
- **Status Enum:** `TRIAL`, `ACTIVE`, `PAST_DUE`, `SUSPENDED`, `EXPIRED`.
- **Access Rule:**
  - `evaluateSubscriptionStatus(org)` determines `isAccessAllowed`.
  - `TRIAL` and `ACTIVE`: Full access.
  - `PAST_DUE` / `EXPIRED`: Grace period of 7 days (`GRACE_PERIOD_DAYS = 7`). If within grace period, access allowed with warning banner; after grace period, access blocked.
  - `SUSPENDED`: Access blocked immediately (data strictly preserved).
  - Super admins bypass subscription gating completely.

---

## 5. 🗄️ Database & Prisma Migration Protocol
- **Database:** Neon PostgreSQL with connection pooling.
- **Rules:**
  - When modifying `prisma/schema.prisma`, NEVER edit production database schemas manually.
  - Create a migration: `npx prisma migrate dev --name <migration_name>`.
  - In production or CI, apply via: `npx prisma migrate deploy`.
  - Regenerate client: `npx prisma generate`.

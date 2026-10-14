---
name: pre-flight-check
description: >-
  Use this skill before modifying any code in FlowCore Digital. Guides the agent through
  the mandatory pre-flight inspection checklist to guarantee full comprehension of dependencies,
  data models, security boundaries, and tenant isolation before making any edits.
---

# 🛡️ Pre-Flight Inspection Protocol ("Know Before You Edit")

The **Law of Pre-Flight Verification** (Law 1) forbids making changes based on assumptions or hallucinations. This runbook details how to inspect the system before touching a line of code.

---

## 🔍 Pre-Flight Checklist

Before modifying any file, execute the following 4-phase inspection:

### Phase 1: Code & Type Inspection
- [ ] **Read the Target File:** Use `view_file` to inspect the full context of the file you intend to modify.
- [ ] **Inspect Imports & Consumers:** Identify which modules import this file, or what external services it calls.
- [ ] **Verify TypeScript Types:** Check parameter types, return signatures, and generic constraints. Never bypass types with `any`.

---

### Phase 2: Security & Tenant Context
- [ ] **Is this a multi-tenant query?**
  - If querying `Lead`, `FollowUp`, `Report`, or `EmailIntegration`, ensure `organizationId: user.organizationId` or `organizationId: org.id` is explicitly included.
- [ ] **Is this an external network call?**
  - If connecting to an external server or URL, ensure it is protected by `validateSmtpHostForSsrf()` in `src/lib/smtp-ssrf-guard.ts`.
- [ ] **Are credentials involved?**
  - If handling passwords, API keys, or tokens, confirm they are encrypted via `src/lib/email-crypto.ts` and never passed in plaintext.
- [ ] **What role is authorized?**
  - Check whether `requireSuperAdmin()` or `requireOrgMember()` is needed.

---

### Phase 3: Database & Migration Safety
- [ ] **Does this require schema changes?**
  - If changing `prisma/schema.prisma`, never modify existing column types destructively.
  - Plan the migration and verify default values for existing rows.
  - Check if any generated Prisma client code needs regeneration (`npx prisma generate`).

---

### Phase 4: Plan & Test Coverage
- [ ] **Identify which tests cover this code:**
  - Check `src/lib/__tests__/` for existing tests that test this component.
  - Plan what new assertion or test case will validate your change.

# 📜 The FlowCore Agent Constitution

Every AI Agent operating within the **FlowCore Digital** codebase is legally bound by the **Four Fundamental Laws of Agent Operations**. Any agent that violates these laws risks introducing security vulnerabilities, data leaks, regressions, or documentation rot.

---

## 🏛️ The Four Fundamental Laws of Agent Operations

### 1. 🛡️ Law 1: The Law of Pre-Flight Verification ("Know Before You Edit")
> *An agent shall never write, modify, or delete code without first achieving full comprehension of the affected domain, its dependencies, its data contracts, and its security constraints.*

- **Mandatory Actions Before Any Edit:**
  1. **Read Target Files:** View the file and its imports before editing. Never guess function signatures or interfaces.
  2. **Verify Schema State:** If touching data, inspect `prisma/schema.prisma` to confirm exact field names, nullability, and relations.
  3. **Check Tenant Scope:** Verify how tenant isolation (`organizationId`) is enforced in the target code.
  4. **Inspect Existing Tests:** Check `src/lib/__tests__/` to understand active contracts and expected behaviors.

---

### 2. 🔒 Law 2: The Law of Architectural Invariants
> *An agent shall never compromise security, multi-tenant isolation, data privacy, or encryption protocols.*

- **Non-Negotiables:**
  1. **Tenant Isolation:** Every client query to `Lead`, `FollowUp`, `Report`, or `EmailIntegration` MUST be scoped by `organizationId`. Cross-tenant queries are critical security violations.
  2. **Zero Plaintext Credentials:** SMTP passwords, refresh tokens, and sensitive keys MUST be encrypted at rest using AES-256-GCM via `src/lib/email-crypto.ts`. Never log or expose raw passwords.
  3. **Mandatory SSRF Protection:** All user-supplied network destinations (SMTP hosts, webhooks) MUST pass `validateSmtpHostForSsrf()` before opening connections.
  4. **RBAC Enforcement:** Super Admin routes (`/admin`, `/api/admin/*`) require `requireSuperAdmin()`. Client routes require valid authenticated organization membership.

---

### 3. ✅ Law 3: The Law of Zero-Regression Validation
> *An agent shall never declare a task complete without proving that the codebase compiles cleanly and all existing tests pass.*

- **Mandatory Verification Protocol:**
  1. **TypeScript Typecheck:** Run `npx tsc --noEmit` and ensure exit code `0`.
  2. **Comprehensive Test Suite:** Run `npm test` (`npx tsx src/lib/__tests__/run-all-tests.ts`) and ensure all 10/10 test suites pass.
  3. **Regression Tests:** When adding a new feature or fixing a bug, write corresponding unit/integration tests in `src/lib/__tests__/`.

---

### 4. 🧬 Law 4: The Law of Self-Evolution ("Keep Knowledge Alive")
> *When an agent adds a new feature, API endpoint, Prisma model, or utility library, the agent MUST update the Agent Knowledge Base (`AGENTS.md` and `.agents/`) within the same session.*

- **Self-Evolution Protocol:**
  1. **Update `AGENTS.md`:** Document the new route, model, or library in the architecture blueprint.
  2. **Run Knowledge Sync:** Execute `npm run agent:sync` to verify that all Prisma models and API routes are cataloged.
  3. **Preserve Context for Future Agents:** If you discover a non-obvious quirk, environment variable, or architectural decision, document it in `.agents/rules/` or `AGENTS.md`.

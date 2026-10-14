# 🤖 FlowCore Digital — Gemini & Antigravity Agent Guidelines

> **PRIMARY DIRECTIVE:**  
> All agents working in this repository are governed by the **Four Fundamental Laws of Agent Operations** documented in [AGENTS.md](./AGENTS.md).

---

## 🏛️ Summary of The Four Laws

1. **Law 1: Pre-Flight Verification ("Know Before You Edit"):** Always read target files, check `prisma/schema.prisma`, verify types, and understand dependencies before editing. Never guess or hallucinate.
2. **Law 2: Architectural Invariants:** Preserve tenant isolation (`where: { organizationId }`), encrypt sensitive credentials at rest with AES-256-GCM (`src/lib/email-crypto.ts`), enforce SSRF protection (`validateSmtpHostForSsrf`), and guard admin routes with `requireSuperAdmin()`.
3. **Law 3: Zero-Regression Validation:** Run `npx tsc --noEmit` and `npm test` after all changes. Code is not complete until both pass with 0 errors.
4. **Law 4: Self-Evolution:** Whenever adding new models, routes, or features, run `npx tsx .agents/scripts/sync-agent-knowledge.ts` and update `AGENTS.md` before finishing.

For the complete architectural blueprint and API catalog, consult [AGENTS.md](./AGENTS.md) and [.agents/rules/](./.agents/rules/).

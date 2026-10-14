---
name: self-evolution
description: >-
  Use this skill whenever you add, alter, or remove a feature, API route, Prisma model,
  or utility library in FlowCore Digital. Guides the automatic synchronization of the Agent
  Knowledge Base to maintain self-evolving agent memory.
---

# 🧬 Self-Evolution Protocol

The **Law of Self-Evolution** (Law 4) mandates that every agent leaving the codebase must leave the knowledge base updated. Outdated agent files cause future hallucinations, broken assumptions, and wasted cycles.

---

## 📋 The 5-Step Self-Evolution Workflow

Whenever you introduce a new feature, database field, route, or library:

### Step 1: Identify Impacted Artifacts
Determine which of the following were changed:
- **Database Schema:** Added/changed models or enums in `prisma/schema.prisma`.
- **API Endpoints:** Added/changed files in `src/app/api/**/route.ts`.
- **Core Libraries:** Added/changed files in `src/lib/*.ts`.
- **UI Components & Pages:** Added/changed pages in `src/app/dashboard/` or `src/app/admin/`.

---

### Step 2: Run the Manifest & Sync Script
Execute the codebase scanner:
```bash
npx tsx .agents/scripts/sync-agent-knowledge.ts
```
The script will:
1. Scan all active Prisma models, enums, API routes, and lib modules.
2. Update `.agents/codebase-manifest.json`.
3. Check `AGENTS.md` to see if any new models or routes are missing from the documentation.

---

### Step 3: Update `AGENTS.md` & Blueprint
If the sync script flags missing models or routes, or if you introduced new conventions:
1. Edit `AGENTS.md` and `.agents/rules/03-codebase-blueprint.md`.
2. Add a summary row for the new model or route with its HTTP methods and purpose.
3. If new environment variables were introduced, update `.env.example` and document them.

---

### Step 4: Add or Update Regression Tests
Never ship a feature without tests:
1. Create or extend a test file in `src/lib/__tests__/`.
2. Register the test runner in `src/lib/__tests__/run-all-tests.ts`.
3. Run `npm test` and ensure all tests pass cleanly.

---

### Step 5: Verification & Commit Checklist
Before closing your turn:
- [ ] `npx tsc --noEmit` exits with 0.
- [ ] `npm test` passes 100%.
- [ ] `npx tsx .agents/scripts/sync-agent-knowledge.ts` reports zero missing models or routes.
- [ ] Changes are clearly described in commit message.

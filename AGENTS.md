# 🤖 FlowCore Digital — Agent Constitution & Knowledge Base

> **CRITICAL DIRECTIVE FOR ALL AI AGENTS:**  
> This file is the primary governing constitution and comprehensive knowledge base for FlowCore Digital. Any agent operating in this repository **must** read, understand, and strictly obey the Four Fundamental Laws and Architectural Invariants defined herein.

---

## 🏛️ The Four Fundamental Laws of Agent Operations

```
┌────────────────────────────────────────────────────────────────────────┐
│                        THE FOUR AGENT LAWS                             │
├────────────────────────────────────────────────────────────────────────┤
│ 1. PRE-FLIGHT VERIFICATION  │ Know before you edit. Read & trace first.│
│ 2. ARCHITECTURAL INVARIANTS │ Preserve tenant isolation, crypto & SSRF.│
│ 3. ZERO REGRESSION          │ Compile cleanly & pass 10/10 test suites.│
│ 4. SELF-EVOLUTION           │ Update this file whenever code evolves.  │
└────────────────────────────────────────────────────────────────────────┘
```

### 1. 🛡️ Law 1: The Law of Pre-Flight Verification ("Know Before You Edit")
* **No Blind Edits:** Never modify code without first inspecting the target file, its dependencies, and imported modules.
* **Schema Verification:** Before referencing database fields, verify the active definitions in `prisma/schema.prisma`.
* **Type Awareness:** Never use `any` to bypass TypeScript safety. Verify interfaces and function signatures prior to implementation.

### 2. 🔒 Law 2: The Law of Architectural Invariants
* **Tenant Isolation:** Every client query to `Lead`, `FollowUp`, `Report`, or `EmailIntegration` MUST be scoped with `organizationId: user.organizationId`.
* **Zero Plaintext Secrets:** Passwords and OAuth tokens must be encrypted with AES-256-GCM using `src/lib/email-crypto.ts`.
* **Mandatory SSRF Protection:** User-supplied SMTP hosts and webhook endpoints must pass `validateSmtpHostForSsrf()`.
* **Role-Based Access Control:** Protect `/admin` and `/api/admin/*` with `requireSuperAdmin()`. Protect dashboard routes with `syncAppUser()`.

### 3. ✅ Law 3: The Law of Zero-Regression Validation
* **TypeScript Compilation:** Always run `npx tsc --noEmit` and guarantee `0` errors.
* **Test Suite:** Always run `npm test` (`npx tsx src/lib/__tests__/run-all-tests.ts`) and ensure all 10/10 suites pass.
* **New Feature Tests:** Any new service or endpoint must be accompanied by automated tests in `src/lib/__tests__/`.

### 4. 🧬 Law 4: The Law of Self-Evolution ("Keep Knowledge Alive")
* **Automatic Knowledge Synchronization:** Whenever you add or modify a Prisma model, API endpoint, or core library, you MUST update this `AGENTS.md` file and `.agents/rules/` before concluding your turn.
* **Run Sync Scanner:** Run `npm run agent:sync` (`npx tsx .agents/scripts/sync-agent-knowledge.ts`) to verify that the codebase manifest and documentation are in complete alignment.

---

## 🏗️ System Architecture & Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 15.5.18 (App Router, Turbopack) | Server Components, Route Handlers, React 19 |
| **Database** | Neon PostgreSQL via Prisma ORM 5.22.0 | Multi-tenant schema with connection pooling |
| **Authentication** | Clerk (`@clerk/nextjs` 7.3.3) | Identity management, session cookies, clock-skew resilience |
| **Email Engine** | Nodemailer + Google OAuth 2.0 + MS Graph | Multi-provider outbound email dispatch engine |
| **Security & Crypto** | Node.js `node:crypto` (AES-256-GCM) | Symmetric encryption for credentials and OAuth tokens at rest |
| **Styling** | Tailwind CSS v4 + Radix UI + Lucide Icons | Responsive dashboard UI with high aesthetic finish |
| **Analytics & Export** | Recharts, jsPDF, SheetJS (xlsx) | Visual analytics, CSV, Excel, and PDF report generation |

---

## 🗄️ Database Schema & Models (`prisma/schema.prisma`)

### Models
1. **`Organization`**: Workspace root representing a client business (gym, fitness studio).
   - Fields: `id`, `name`, `slug` (unique), `webhookSecret`, `ownerEmail`, `allowedEmails`, `businessType`, `subscriptionPlan`, `subscriptionStatus`, `subscriptionStartedAt`, `subscriptionExpiresAt`, `paymentDueAt`, `pastDueSince`, `suspendedAt`, `customStatusLabels`, `formConfig`.
   - Relations: `users`, `leads`, `reports`, `emailIntegration`, `emailTemplates`.
2. **`User`**: User entity synced from Clerk identity.
   - Fields: `id`, `clerkUserId` (unique), `email`, `name`, `role` (`SUPER_ADMIN` | `CLIENT`), `organizationId`, `organizationRole` (`OWNER` | `MEMBER`).
3. **`Lead`**: CRM sales lead captured via embed script or webhooks.
   - Fields: `id`, `organizationId`, `name`, `phone`, `email`, `serviceInterested`, `source`, `notes`, `customFields`, `status` (`NEW_LEAD`, `CONTACTED`, `JOINED`, `NOT_INTERESTED`, `FOLLOW_UP_PENDING`), `joined`, `followUpStage`, `followups`.
4. **`FollowUp`**: Automated or manual follow-up schedule item.
   - Fields: `id`, `leadId`, `sequenceDay`, `dueAt`, `status` (`PENDING`, `COMPLETED`, `CANCELLED`), `cancelledReason`.
5. **`Report`**: Daily aggregated snapshot metrics.
   - Fields: `id`, `organizationId`, `reportDate` (Date), `totalLeads`, `contactedLeads`, `joinedCustomers`.
   - Constraints: `@@unique([organizationId, reportDate])`.
6. **`EmailIntegration`**: Outbound email configuration for the workspace.
   - Fields: `id`, `organizationId` (unique), `provider` (`gmail`, `smtp`, `microsoft`), `email`, `accessToken`, `refreshToken`, `tokenExpiresAt`, `smtpHost`, `smtpPort`, `smtpSecure`, `smtpUser`, `encryptedPassword`, `passwordIv`, `passwordTag`, `lastVerifiedAt`.
7. **`EmailTemplate`**: Custom tenant email copy for welcome and automated follow-up outreach.
   - Fields: `id`, `organizationId`, `type` (`WELCOME`, `FOLLOWUP_DAY_1`, `FOLLOWUP_DAY_3`), `subject`, `body`, `createdAt`, `updatedAt`.
   - Constraints: `@@unique([organizationId, type])`.

### Enums
- `UserRole`: `SUPER_ADMIN`, `CLIENT`
- `OrganizationRole`: `OWNER`, `MEMBER`
- `LeadStatus`: `NEW_LEAD`, `CONTACTED`, `JOINED`, `NOT_INTERESTED`, `FOLLOW_UP_PENDING`
- `FollowUpStatus`: `PENDING`, `COMPLETED`, `CANCELLED`
- `BusinessType`: `Gym`, `Fitness_Studio`, `General`
- `SubscriptionPlan`: `GROWTH`
- `SubscriptionStatus`: `TRIAL`, `ACTIVE`, `PAST_DUE`, `SUSPENDED`, `EXPIRED`
- `TemplateType`: `WELCOME`, `FOLLOWUP_DAY_1`, `FOLLOWUP_DAY_3`

---

## 🌐 Complete API Route Map (`src/app/api/`)

### Ingestion & External Webhooks
- `POST /api/intake`: Public form endpoint for website lead generation. Validates slug and records lead.
- `POST /api/webhook/leads`: Webhook receiver for third-party automation tools (Zapier, Make.com).

### CRM & Lead Operations
- `GET /api/leads`: List leads for current authenticated organization.
- `GET, PATCH, DELETE /api/leads/[id]`: Retrieve single lead, update details/status, or delete.
- `PATCH /api/leads/[id]/followup`: Update follow-up status or schedule next outreach.
- `GET /api/followup/pending`: Retrieve pending follow-up tasks due for automation.

### Organization & Multi-Tenant Settings
- `GET, PUT /api/organization/settings/status-labels`: Retrieve and update tenant-specific pipeline status tags.
- `GET, PUT /api/organization/settings/templates`: Retrieve and update custom email templates with AI assistant prefill.
- `GET, PUT /api/organization/settings/form-config`: Retrieve and update tenant website enquiry form configuration, custom fields, services, and styling.

### Email Integration & OAuth
- `POST /api/email-integration/detect`: Auto-detect SMTP host and settings from email domain.
- `POST /api/email-integration/smtp/connect`: Connect and verify custom business SMTP account.
- `POST /api/email-integration/smtp/disconnect`: Disconnect SMTP provider and clean up encrypted secrets.
- `POST /api/email-integration/test`: Send a live verification test email.
- `GET /api/oauth/google/connect`: Redirect to Google OAuth consent screen for Gmail sending.
- `GET /api/oauth/google/callback`: Handle Google OAuth code callback and persist tokens.
- `POST /api/oauth/google/disconnect`: Revoke Google OAuth access.
- `GET /api/oauth/microsoft/connect`: Initiate Microsoft Entra OAuth consent flow.
- `GET /api/oauth/microsoft/callback`: Handle Microsoft OAuth token exchange with PKCE.
- `POST /api/oauth/microsoft/disconnect`: Disconnect Microsoft Graph email integration.
- `POST /api/send-welcome-email`: Dispatch welcome email using tenant integration or fallback.
- `POST /api/send-followup-email`: Dispatch sequence email using tenant integration.

### Scheduled Crons
- `GET /api/cron/daily-reports`: Aggregate nightly CRM stats into `Report`.
- `GET /api/cron/evaluate-subscriptions`: Daily evaluation of subscription expirations and grace periods.
- `GET, POST /api/cron/process-followups`: Automated follow-up sequence processor triggered by cron-jobs.org and Vercel Cron.
- `GET, POST /api/cron/followups`: Alias endpoint for automated follow-up sequence processing.

### Super Admin Platform Endpoints
- `GET, POST /api/admin/organizations`: List all organizations or provision new workspace.
- `GET, PATCH, DELETE /api/admin/organizations/[id]`: Read, update, or remove organization.
- `PATCH /api/admin/organizations/[id]/subscription`: Directly modify subscription configuration.
- `POST /api/admin/organizations/[id]/subscription/activate`: Transition subscription to `ACTIVE`.
- `POST /api/admin/organizations/[id]/subscription/extend`: Extend subscription term by 30 days.
- `POST /api/admin/organizations/[id]/subscription/past-due`: Mark subscription as `PAST_DUE`.
- `POST /api/admin/organizations/[id]/subscription/reactivate`: Reactivate past due or suspended workspace.
- `POST /api/admin/organizations/[id]/subscription/suspend`: Suspend workspace access immediately.

---

## 🛠️ Core Library Directory (`src/lib/`)

- `email-engine.ts`: Master dispatch engine (`dispatchOrganizationEmail`) routing between Gmail, Microsoft Graph, and SMTP.
- `email-crypto.ts`: AES-256-GCM symmetric encryption for passwords and tokens at rest.
- `custom-labels.ts`: Multi-tenant pipeline status tag parsing and display label resolution.
- `form-config.ts`: Website form builder configuration parser, defaults generator, and live embed snippet builder.
- `template-service.ts`: Variable interpolation, AI copywriting prompt generator, and LLM output parser.
- `smtp-ssrf-guard.ts`: Network security guard blocking private IPv4, metadata IPs, and IPv6 loopback.
- `smtp-client.ts`: Nodemailer client wrapper with structured error handling.
- `email-providers.ts`: Known email provider discovery and pre-verified SMTP settings.
- `microsoft-oauth.ts`: Microsoft Entra OAuth 2.0 PKCE client and Graph API token exchange.
- `subscription.ts`: Subscription status machine, 7-day grace period logic, and access check functions.
- `user-sync.ts`: Clerk user hydration and local database mapping (`syncAppUser`).
- `rbac.ts`: Security guards (`requireSuperAdmin`, `requireOrgMember`).
- `leads-service.ts`: Business logic for lead lifecycle and automated followup triggering.
- `followup-processor.ts`: Automated follow-up sequence evaluator, batch processor, tenant email dispatch engine, and 24-hour post-Follow-up #2 auto-close engine (`autoCloseExpiredFollowups`).
- `s1-automation.ts`: Native Vercel direct welcome email dispatcher (`dispatchDirectWelcomeEmail`) and optional legacy webhook dispatcher.
- `reports-service.ts`: Aggregation logic for daily, weekly, and monthly workspace analytics.
- `report-export.ts`: PDF and Excel export engine for CRM and reports tables.
- `security.ts`: Webhook secret validation and timing-safe comparisons.
- `prisma.ts`: Singleton PrismaClient connection.

---

## 🔄 The Self-Evolution Protocol

To ensure agent documentation never rots:

1. **Before making code changes:** Follow `.agents/skills/pre-flight-check/SKILL.md`.
2. **After making code changes:**
   - Run: `npm run agent:sync` (or `npx tsx .agents/scripts/sync-agent-knowledge.ts`).
   - If new models, routes, or libraries were added, update `AGENTS.md` and `.agents/rules/03-codebase-blueprint.md`.
   - Run `npx tsc --noEmit` and `npm test` to verify complete system integrity.

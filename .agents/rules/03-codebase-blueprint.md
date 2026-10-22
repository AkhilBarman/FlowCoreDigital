# 🗺️ FlowCore Codebase Blueprint & Knowledge Base

This file provides a comprehensive index of the active models, API endpoints, core libraries, and frontend pages in FlowCore Digital.

---

## 🗄️ Database Models (`prisma/schema.prisma`)

| Model | Purpose | Key Relations / Fields |
| :--- | :--- | :--- |
| **`Organization`** | Tenant root representing a gym or fitness business workspace | `slug` (unique), `ownerEmail`, `allowedEmails`, `businessType`, `subscriptionStatus`, `leads`, `users`, `reports`, `emailIntegration` |
| **`User`** | Authenticated user profile synchronized from Clerk | `clerkUserId` (unique), `email`, `role` (`SUPER_ADMIN`, `CLIENT`), `organizationId`, `organizationRole` (`OWNER`, `MEMBER`) |
| **`Lead`** | Inbound sales lead generated from website forms or manual entry | `organizationId`, `name`, `email`, `phone`, `serviceInterested`, `source`, `status`, `joined`, `followUpStage`, `followups` |
| **`FollowUp`** | Scheduled automated or manual follow-up task for a lead | `leadId`, `sequenceDay`, `dueAt`, `status` (`PENDING`, `COMPLETED`, `CANCELLED`) |
| **`Report`** | Daily aggregated metrics snapshot for workspace analytics | `organizationId`, `reportDate` (Date), `totalLeads`, `contactedLeads`, `joinedCustomers` (Unique on `[organizationId, reportDate]`) |
| **`EmailIntegration`** | Organization email integration credentials (OAuth & SMTP) | `organizationId` (unique), `provider` (`gmail`, `smtp`, `microsoft`), `email`, encrypted tokens/passwords, `lastVerifiedAt` |

---

## 🌐 API Routes (`src/app/api/`)

### Ingestion & Webhooks
- `POST /api/intake`: Public form submission endpoint. Validates organization slug, captures lead, triggers automated welcome email.
- `POST /api/webhook/leads`: Webhook endpoint for third-party integrations (e.g. Make, Zapier, Webflow). Supports HMAC/secret verification.

### Leads Management
- `GET /api/leads`: Fetch paginated, filtered leads for the current organization.
- `GET, PATCH, DELETE /api/leads/[id]`: Retrieve single lead, update details/status, or delete.
- `PATCH /api/leads/[id]/followup`: Update follow-up status or schedule custom stage.
- `GET /api/followup/pending`: Fetch due follow-up tasks for automation dispatch.

### Email Integration & OAuth
- `POST /api/email-integration/detect`: Automatic provider detection and host resolution from email address.
- `POST /api/email-integration/smtp/connect`: Validate, encrypt, and store custom SMTP credentials.
- `POST /api/email-integration/smtp/disconnect`: Disconnect SMTP credentials and purge encrypted secrets.
- `POST /api/email-integration/test`: Send a real-time verification test email to confirm outbound deliverability.
- `GET /api/oauth/google/connect`: Initiate Google OAuth flow with offline refresh token scopes.
- `GET /api/oauth/google/callback`: Handle Google OAuth code exchange, store tokens, and redirect.
- `POST /api/oauth/google/disconnect`: Revoke Google OAuth tokens and remove integration record.
- `GET /api/oauth/microsoft/connect`: Initiate Microsoft Entra OAuth with `Mail.Send` scope.
- `GET /api/oauth/microsoft/callback`: Handle Microsoft OAuth token exchange with PKCE verification.
- `POST /api/oauth/microsoft/disconnect`: Remove Microsoft OAuth integration.
- `POST /api/send-welcome-email`: Dispatch welcome email using organization integration or fallback.
- `POST /api/send-followup-email`: Dispatch scheduled sequence email using organization integration.

### Cron & Scheduled Tasks
- `GET /api/cron/daily-reports`: Nightly aggregation cron to calculate daily lead KPIs into `Report`.
- `GET /api/cron/evaluate-subscriptions`: Daily subscription evaluation to transition statuses (e.g. active to past due, past due to suspended).

### Super Admin Console (`/api/admin/`)
- `GET, POST /api/admin/organizations`: List all organizations or create a new organization.
- `GET, PATCH, DELETE /api/admin/organizations/[id]`: Manage workspace identity, slug, and settings.
- `PATCH /api/admin/organizations/[id]/subscription`: Direct update of subscription plan/dates.
- `POST /api/admin/organizations/[id]/subscription/activate`: Mark organization subscription as `ACTIVE`.
- `POST /api/admin/organizations/[id]/subscription/extend`: Extend current subscription by 30 days.
- `POST /api/admin/organizations/[id]/subscription/past-due`: Mark subscription as `PAST_DUE`.
- `POST /api/admin/organizations/[id]/subscription/reactivate`: Restore suspended/past due workspace to `ACTIVE`.
- `POST /api/admin/organizations/[id]/subscription/suspend`: Suspend organization workspace.

---

## 🛠️ Core Libraries (`src/lib/`)

- `email-engine.ts`: Multi-provider dispatch orchestrator (`dispatchOrganizationEmail`, `sendMailThroughGmail`, `sendMailThroughSmtp`, `sendMailThroughMicrosoft`).
- `email-crypto.ts`: AES-256-GCM symmetric encryption for SMTP passwords and OAuth tokens at rest.
- `smtp-ssrf-guard.ts`: Strict network validator against private IPs, AWS/GCP metadata endpoints, and non-standard SMTP ports.
- `smtp-client.ts`: High-resilience Nodemailer transport wrapper with structured error classification.
- `email-providers.ts`: Pre-verified MX domain mapping and detection for Gmail, Outlook, Yahoo, Zoho, Fastmail, SendGrid.
- `microsoft-oauth.ts`: PKCE generation, authorization URL construction, and token exchange for Microsoft Graph.
- `subscription.ts`: Subscription status machine, 7-day grace period evaluator, and access guards.
- `user-sync.ts`: Clerk user hydration and local DB synchronization (`syncAppUser`).
- `rbac.ts`: Role-based access control helpers (`requireSuperAdmin`, `requireOrgMember`).
- `leads-service.ts`: Lead creation, status updates, and automation pipeline triggers.
- `followup-processor.ts`: Automated follow-up sequence evaluator, batch processor, tenant email dispatch engine, and 24-hour post-Follow-up #2 auto-close engine (`autoCloseExpiredFollowups`).
- `reports-service.ts`: Daily analytics roll-up calculations and caching.
- `report-export.ts`: Client-side / server-side export formatting for PDF (`jspdf`) and Excel (`xlsx`).
- `security.ts`: Webhook signature verification and constant-time string comparison.
- `prisma.ts`: Singleton PrismaClient instance with global reuse in Next.js development.

---

## 💻 Frontend Structure (`src/app/`)

- `/dashboard`: Client workspace overview (Lead statistics, recent leads, quick actions).
- `/dashboard/leads`: Full CRM lead pipeline table, filtering by status, search, and lead modal.
- `/dashboard/reports`: Analytics reporting dashboard with date picker, charts (`recharts`), and PDF/XLSX export.
- `/dashboard/settings`: Workspace settings (Organization profile, subscription card, email integration manager, website embed snippet).
- `/admin`: Super Admin console dashboard (Total organizations, platform MRR, active users).
- `/admin/organizations`: Full organization list, tenant search, and management modals.
- `/admin/leads`: Cross-tenant lead inspection and platform analytics.

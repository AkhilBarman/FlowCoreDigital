# FlowCore Digital

Multi-tenant lead operations MVP for service businesses: Clerk auth, Prisma + PostgreSQL (Neon), webhook ingestion, Make.com hooks, Resend owner alerts, and a Super Admin control plane.

## Stack

- Next.js 15 (App Router, API routes)
- TypeScript, Tailwind CSS v4, Shadcn UI (Base UI)
- Prisma 5 + PostgreSQL
- Clerk (sessions + middleware)
- Resend (email, optional)
- Vercel (`vercel.json` cron)

## Local setup

1. Copy environment variables:

   ```bash
   cp .env.example .env
   ```

2. Set `DATABASE_URL` to a Neon connection string (or local Postgres).

3. Apply the schema:

   ```bash
   npx prisma migrate deploy
   ```

4. Configure Clerk keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) and set `FLOWCORE_SUPER_ADMIN_EMAILS` to your Clerk sign-in email (comma-separated for multiple admins). Any verified email on the Clerk account can match the allowlist, not only the primary address.

   Paste keys **exactly** from **Clerk Dashboard → Configure → API keys** for one application. The publishable key is sensitive to typos (Clerk shows **“Publishable key not valid”** if a single Base64 character is wrong). The secret key must be from the **same** app as the publishable key.

5. Set Clerk path env vars so hosted components and the Clerk dashboard stay aligned:

   - `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`
   - `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`

   Optional: set `NEXT_PUBLIC_CLERK_SIGN_IN_FORCE_REDIRECT_URL=/dashboard` if you want every completed sign-in to ignore `redirect_url` and always land on the dashboard.

   In the [Clerk Dashboard](https://dashboard.clerk.com) → **Paths**, use the same sign-in/sign-up paths and add `http://localhost:3000/dashboard` (and your production URL) under **Allowed redirect URLs**.

6. If the terminal shows **JWT cannot be used prior to not before date** (`nbf`) or **clock skew**, sync Windows date/time first. If it still happens, set `CLERK_CLOCK_SKEW_IN_MS=120000` (or higher) in `.env` so Clerk accepts tokens while your clock catches up—the middleware uses this for session verification.

7. **Common `.env` mistakes**

   - `NEXT_PUBLIC_CLERK_SIGN_IN_URL` must be **`/sign-in`**, not `/dashboard`. `NEXT_PUBLIC_CLERK_SIGN_UP_URL` must be **`/sign-up`**, not `/admin`. Wrong values cause Clerk redirect loops with middleware.
   - Publishable keys must match **Clerk Dashboard → API Keys** exactly (same app as `CLERK_SECRET_KEY`). Development keys look like `pk_test_<unpadded-base64>` and often end with a letter such as `Q`—do not “fix” padding unless you are pasting the full key from the dashboard.
   - **Blank `/sign-in` on `*.vercel.app` with live keys:** Clerk auto-proxies scripts through `/__clerk/*`. Middleware must include that path (see `src/middleware.ts`); otherwise `clerk.browser.js` 404s and the page stays white. `npm run dev` with `pk_test` does not enable this proxy, so the bug only shows on Vercel/`next start` with production keys.

8. Run the app:

   ```bash
   npm install
   npm run dev
   ```

## Primary routes

| Area | Path |
| --- | --- |
| Marketing | `/` |
| Client dashboard | `/dashboard`, `/dashboard/leads`, `/dashboard/reports` |
| Super Admin | `/admin`, `/admin/organizations/*` (Manage → org leads; settings & webhook on org page) |
| Lead webhook | `POST /api/webhook/leads` |
| Daily reports cron | `GET /api/cron/daily-reports` (requires `Authorization: Bearer $CRON_SECRET`) |

## Webhook contract

Headers (required):

- `X-FlowCore-Organization-Slug`: organization slug from the admin console
- `X-FlowCore-Webhook-Secret`: secret shown on the organization record

JSON body fields: `name`, `phone` (optional), `email` (optional), `service`, `source` (optional, defaults to `Website Form`).

## Automation stopping rules

Follow-up rows (Day 1 and Day 3) are created for new leads while `automationActive` is true. The platform sets `automationActive` to false and cancels pending follow-ups when **any** of the following is true:

- `joined` is true
- `status` is `JOINED`
- `status` is `NOT_INTERESTED`

When automation transitions from active to stopped, FlowCore optionally calls the organization `makeStopWebhookUrl` (Make.com) so downstream scenarios can branch.

## Vercel

- Set the same environment variables as production in the Vercel project.
- Add `CRON_SECRET`; Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when invoking `/api/cron/daily-reports`.
- Ensure `NEXT_PUBLIC_APP_URL` matches the deployed origin for accurate webhook examples in the admin UI.

## Folder map (high level)

- `src/app` — routes (marketing, dashboard, admin, auth, API)
- `src/components` — UI primitives (`ui/`) and feature components (`dashboard/`, `admin/`, `leads/`)
- `src/lib` — Prisma client, RBAC, lead pipeline, Make/Resend helpers, validations
- `prisma` — schema and SQL migrations

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhook/leads",
  "/api/intake",
  "/api/cron/daily-reports",
  "/api/leads/:id",
  "/api/leads/:id/followup",
  "/api/followup/pending",
  "/api/send-welcome-email",
  "/api/send-followup-email",
]);

/** Allow local clock drift vs Clerk servers (ms). Default 5s is too small when OS time is behind. */
const clerkClockSkewMs = (() => {
  const raw = process.env.CLERK_CLOCK_SKEW_IN_MS;
  const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? n : 120_000;
})();

/**
 * Super-admin access for `/admin` and `/api/admin/*` is enforced in Node via
 * `requireSuperAdmin()` (admin layout + route handlers). Clerk session JWTs
 * in Edge often omit email / fresh publicMetadata, so JWT-only middleware
 * checks caused false redirects for real platform admins.
 */
export default clerkMiddleware(
  async (auth, req) => {
    if (!isPublicRoute(req)) {
      await auth.protect();
    }
  },
  { clockSkewInMs: clerkClockSkewMs },
);

export const config = {
  matcher: [
    // Clerk auto-proxy on *.vercel.app (live keys) serves clerk-js/ui from /__clerk/*.
    // Those URLs end in .js — they must not be excluded by the static-file skip below.
    "/__clerk/:path*",
    "/((?!.+\\.[\\w]+$|_next).*)",
    "/",
    "/(api|trpc)(.*)",
  ],
};

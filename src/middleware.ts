import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/robots.txt",
  "/sitemap.xml",
  "/automated-lead-follow-up",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/sso-callback(.*)",
  "/api/webhook/leads",
  "/api/intake",
  "/api/cron/(.*)",
  "/api/leads/:id",
  "/api/leads/:id/followup",
  "/api/followup/pending",
  "/api/send-welcome-email",
  "/api/send-followup-email",
  "/demo-embed.html",
  "/test-form(.*)",
  "/privacy",
  "/terms",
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
    "/__clerk/:path*",
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jwt|webp|png|jpg|jpeg|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};

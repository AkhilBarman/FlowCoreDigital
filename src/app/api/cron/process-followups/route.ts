import { NextResponse } from "next/server";
import { processDueFollowUps } from "@/lib/followup-processor";
import { timingSafeCompare } from "@/lib/security";

export const runtime = "nodejs";

function authenticateCronRequest(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const makeApiKey = process.env.MAKE_API_KEY;

  const url = new URL(req.url);
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : null;

  const headerSecret =
    req.headers.get("x-cron-secret") ||
    req.headers.get("x-api-key") ||
    req.headers.get("x-make-api-key");

  const querySecret =
    url.searchParams.get("secret") ||
    url.searchParams.get("key") ||
    url.searchParams.get("apiKey");

  const candidate = bearerToken || headerSecret || querySecret;

  if (!candidate) {
    return false;
  }

  // Validate against CRON_SECRET if configured
  if (cronSecret && timingSafeCompare(candidate, cronSecret)) {
    return true;
  }

  // Validate against legacy MAKE_API_KEY / global scheduler key
  if (makeApiKey && timingSafeCompare(candidate, makeApiKey)) {
    return true;
  }

  return false;
}

/**
 * Endpoint for cron-jobs.org and Vercel Cron to trigger automated lead follow-up email processing.
 * Accepts GET and POST.
 */
export async function GET(req: Request) {
  if (!authenticateCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDueFollowUps();
  return NextResponse.json(result, { status: 200 });
}

export async function POST(req: Request) {
  if (!authenticateCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDueFollowUps();
  return NextResponse.json(result, { status: 200 });
}

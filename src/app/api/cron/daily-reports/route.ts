import { NextResponse } from "next/server";
import { upsertDailyReportsForUtcDate } from "@/lib/reports-service";
import { timingSafeCompare } from "@/lib/security";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!secret || !timingSafeCompare(bearer, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const day = new Date();
  await upsertDailyReportsForUtcDate(day);

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { requireOrgUser } from "@/lib/user-sync";
import { detectProviderFromEmailAsync, normalizeEmail } from "@/lib/email-providers";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`email-detect:${clientIp}`, 30, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

    // Authenticate user & ensure belongs to an organization
    await requireOrgUser();

    let body: { email?: unknown };
    try {
      body = (await req.json()) as { email?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body.email || typeof body.email !== "string") {
      return NextResponse.json({ error: "Missing or invalid email address" }, { status: 400 });
    }

    let normalizedEmail: string;
    try {
      normalizedEmail = normalizeEmail(body.email);
    } catch (valErr) {
      return NextResponse.json(
        { error: valErr instanceof Error ? valErr.message : "Invalid email address" },
        { status: 400 }
      );
    }

    const detection = await detectProviderFromEmailAsync(normalizedEmail);

    return NextResponse.json({
      success: true,
      email: normalizedEmail,
      detection,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "Unauthorized" || err.message === "No organization")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("[api:email-integration:detect] Unexpected error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

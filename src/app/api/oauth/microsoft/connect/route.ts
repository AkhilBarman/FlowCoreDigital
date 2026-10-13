import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireOrgUser } from "@/lib/user-sync";
import { generatePkcePair, buildMicrosoftAuthUrl } from "@/lib/microsoft-oauth";

export const dynamic = "force-dynamic";

export async function GET() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const settingsUrl = `${appUrl}/dashboard/settings`;

  try {
    // 1. Authenticate and ensure user belongs to an organization
    await requireOrgUser();

    // 2. Generate cryptographically random state for CSRF protection
    const state = crypto.randomUUID();

    // 3. Generate PKCE code challenge and verifier
    const pkce = generatePkcePair();

    // 4. Set state and code verifier in secure cookies
    const cookieStore = await cookies();
    const isProduction = process.env.NODE_ENV === "production";

    cookieStore.set("microsoft_oauth_state", state, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 600, // 10 minutes
    });

    cookieStore.set("microsoft_oauth_code_verifier", pkce.codeVerifier, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 600, // 10 minutes
    });

    // 5. Construct Microsoft authorization URL
    const authUrl = buildMicrosoftAuthUrl({
      state,
      codeChallenge: pkce.codeChallenge,
    });

    return NextResponse.redirect(authUrl);
  } catch (error) {
    console.error("[oauth:microsoft:connect] Failed to initiate Microsoft OAuth:", error);
    return NextResponse.redirect(`${settingsUrl}?error=oauth_init_failed`);
  }
}

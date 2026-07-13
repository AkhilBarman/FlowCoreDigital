import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireOrgUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 1. Authenticate and ensure user belongs to an organization
    await requireOrgUser();

    // 2. Generate a secure random state for CSRF
    const state = crypto.randomUUID();

    // 3. Set the state in a cookie
    const cookieStore = await cookies();
    cookieStore.set("google_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600, // 10 minutes
    });

    // 4. Build redirect URI
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const redirectUri = `${appUrl}/api/oauth/google/callback`;

    // 5. Construct Google OAuth URL
    const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    googleAuthUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
    googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
    googleAuthUrl.searchParams.set("response_type", "code");
    googleAuthUrl.searchParams.set(
      "scope",
      "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email"
    );
    googleAuthUrl.searchParams.set("access_type", "offline");
    googleAuthUrl.searchParams.set("prompt", "consent");
    googleAuthUrl.searchParams.set("state", state);

    return NextResponse.redirect(googleAuthUrl.toString());
  } catch (error) {
    console.error("[oauth:connect] Failed to initiate Google OAuth:", error);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return NextResponse.redirect(`${appUrl}/dashboard/settings?error=oauth_init_failed`);
  }
}

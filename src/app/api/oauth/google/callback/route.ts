import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireOrgUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { encryptToken } from "@/lib/email-crypto";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");
  const errorParam = searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const settingsUrl = `${appUrl}/dashboard/settings`;

  try {
    // 1. Check for errors returned by Google
    if (errorParam) {
      console.error("[oauth:callback] Google returned error:", errorParam);
      return NextResponse.redirect(`${settingsUrl}?error=google_oauth_denied`);
    }

    if (!code || !stateParam) {
      console.error("[oauth:callback] Missing code or state parameters");
      return NextResponse.redirect(`${settingsUrl}?error=invalid_oauth_response`);
    }

    // 2. CSRF Validation
    const cookieStore = await cookies();
    const cookieState = cookieStore.get("google_oauth_state")?.value;

    // Clear state cookie immediately
    cookieStore.delete("google_oauth_state");

    if (!cookieState || cookieState !== stateParam) {
      console.error("[oauth:callback] CSRF state mismatch or expired");
      return NextResponse.redirect(`${settingsUrl}?error=state_mismatch`);
    }

    // 3. Authenticate User & Validate Tenant
    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    if (!organizationId) {
      console.error("[oauth:callback] User has no active organization");
      return NextResponse.redirect(`${settingsUrl}?error=no_organization`);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      console.error("[oauth:callback] Missing Google Client ID or Secret in environment");
      return NextResponse.redirect(`${settingsUrl}?error=missing_credentials`);
    }

    // 4. Token Exchange
    const redirectUri = `${appUrl}/api/oauth/google/callback`;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      console.error("[oauth:callback] Token exchange failed:", errorData);
      return NextResponse.redirect(`${settingsUrl}?error=token_exchange_failed`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token;

    if (!accessToken) {
      console.error("[oauth:callback] Access token is missing from Google response");
      return NextResponse.redirect(`${settingsUrl}?error=missing_access_token`);
    }

    // 5. Fetch User Profile to get Connected Email
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!profileResponse.ok) {
      console.error("[oauth:callback] Failed to fetch user info from Google");
      return NextResponse.redirect(`${settingsUrl}?error=profile_fetch_failed`);
    }

    const profileData = await profileResponse.json();
    const email = profileData.email;

    if (!email) {
      console.error("[oauth:callback] Connected email address not found in profile response");
      return NextResponse.redirect(`${settingsUrl}?error=email_not_found`);
    }

    // 6. Securely Store Tokens (Server-Side Only)
    // If a refresh token was not returned (e.g. if the user didn't see the consent screen),
    // we try to keep the existing refresh token, but since we use prompt=consent, it should always be returned.
    const existingIntegration = await prisma.emailIntegration.findUnique({
      where: { organizationId },
    });

    const finalRefreshToken = refreshToken || existingIntegration?.refreshToken;

    if (!finalRefreshToken) {
      console.error("[oauth:callback] Refresh token is missing and no existing refresh token was found");
      return NextResponse.redirect(`${settingsUrl}?error=missing_refresh_token`);
    }

    const encryptedAccessToken = encryptToken(accessToken);
    const encryptedRefreshToken = encryptToken(finalRefreshToken);

    await prisma.emailIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        provider: "gmail",
        email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        lastVerifiedAt: new Date(),
      },
      update: {
        email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        lastVerifiedAt: new Date(),
      },
    });

    return NextResponse.redirect(`${settingsUrl}?success=gmail_connected`);
  } catch (error) {
    console.error("[oauth:callback] Unexpected error during Google OAuth callback:", error);
    return NextResponse.redirect(`${settingsUrl}?error=unexpected_callback_error`);
  }
}

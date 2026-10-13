import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireOrgUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { timingSafeCompare } from "@/lib/security";
import { encryptToken } from "@/lib/email-crypto";
import {
  exchangeMicrosoftCode,
  fetchMicrosoftUserProfile,
  hasMailSendScope,
} from "@/lib/microsoft-oauth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const settingsUrl = `${appUrl}/dashboard/settings`;

  try {
    // 1. Check for errors returned by Microsoft authorization server
    if (errorParam) {
      console.info(`[oauth:microsoft:callback] Provider returned error: ${errorParam}`);
      if (errorParam === "access_denied") {
        return NextResponse.redirect(`${settingsUrl}?error=microsoft_oauth_cancelled`);
      }
      if (errorDescription && errorDescription.toLowerCase().includes("admin consent")) {
        return NextResponse.redirect(`${settingsUrl}?error=admin_consent_required`);
      }
      return NextResponse.redirect(`${settingsUrl}?error=microsoft_oauth_denied`);
    }

    if (!code || !stateParam) {
      console.error("[oauth:microsoft:callback] Missing code or state parameters");
      return NextResponse.redirect(`${settingsUrl}?error=invalid_oauth_response`);
    }

    // 2. CSRF & PKCE cookie validation
    const cookieStore = await cookies();
    const cookieState = cookieStore.get("microsoft_oauth_state")?.value;
    const codeVerifier = cookieStore.get("microsoft_oauth_code_verifier")?.value;

    console.info(`[oauth:microsoft:callback] Cookie diagnostics: state=${cookieState ? "present" : "MISSING"}, codeVerifier=${codeVerifier ? "present" : "MISSING"}`);

    // Clear state and code verifier cookies immediately to prevent replay
    cookieStore.delete("microsoft_oauth_state");
    cookieStore.delete("microsoft_oauth_code_verifier");

    if (!cookieState || !timingSafeCompare(cookieState, stateParam)) {
      console.error(`[oauth:microsoft:callback] CSRF state mismatch or expired. cookieState=${cookieState ? cookieState.substring(0, 8) + "..." : "null"}, stateParam=${stateParam?.substring(0, 8)}...`);
      return NextResponse.redirect(`${settingsUrl}?error=state_mismatch`);
    }

    if (!codeVerifier) {
      console.error("[oauth:microsoft:callback] Missing PKCE code verifier cookie");
      return NextResponse.redirect(`${settingsUrl}?error=pkce_verification_failed`);
    }

    // 3. Authenticate User & Validate Tenant
    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    if (!organizationId) {
      console.error("[oauth:microsoft:callback] User has no active organization");
      return NextResponse.redirect(`${settingsUrl}?error=no_organization`);
    }

    // 4. Server-Side Token Exchange
    const redirectUri = process.env.MICROSOFT_REDIRECT_URI?.trim() || `${appUrl.replace(/\/+$/, "")}/api/oauth/microsoft/callback`;
    console.info(`[oauth:microsoft:callback] Exchanging code. redirectUri=${redirectUri}, codeVerifier length=${codeVerifier.length}`);

    let tokenData;
    try {
      tokenData = await exchangeMicrosoftCode({
        code,
        codeVerifier,
        redirectUri,
      });
    } catch (exchangeError) {
      const errorMessage = exchangeError instanceof Error ? exchangeError.message : String(exchangeError);
      console.error(`[oauth:microsoft:callback] Token exchange FAILED: ${errorMessage}`);
      console.error("[oauth:microsoft:callback] Full error object:", exchangeError);
      return NextResponse.redirect(`${settingsUrl}?error=token_exchange_failed`);
    }

    // 5. Verify necessary email sending permissions (Mail.Send)
    if (!hasMailSendScope(tokenData.scope)) {
      console.warn("[oauth:microsoft:callback] Microsoft account authorized without Mail.Send permission");
      return NextResponse.redirect(`${settingsUrl}?error=missing_permissions`);
    }

    // 6. Fetch User Profile to get Connected Email
    let profile;
    try {
      profile = await fetchMicrosoftUserProfile(tokenData.access_token);
    } catch (profileError) {
      console.error("[oauth:microsoft:callback] Profile fetch failed:", profileError);
      return NextResponse.redirect(`${settingsUrl}?error=profile_fetch_failed`);
    }

    const email = profile.email;

    // 7. Calculate Token Expiry and Encrypt Tokens at Rest (AES-256-GCM)
    const expiresInSec = tokenData.expires_in || 3600;
    const tokenExpiresAt = new Date(Date.now() + (expiresInSec - 60) * 1000);

    const encryptedAccessToken = encryptToken(tokenData.access_token);
    const encryptedRefreshToken = encryptToken(tokenData.refresh_token);

    // 8. Securely Store Integration in Database
    // Non-destructive update: keeps organization relation intact, nulls out SMTP credentials
    await prisma.emailIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        provider: "microsoft",
        email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt,
        lastVerifiedAt: null, // Pending explicit verification test
        smtpHost: null,
        smtpPort: null,
        smtpSecure: null,
        smtpUser: null,
        encryptedPassword: null,
        passwordIv: null,
        passwordTag: null,
      },
      update: {
        provider: "microsoft",
        email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt,
        lastVerifiedAt: null,
        smtpHost: null,
        smtpPort: null,
        smtpSecure: null,
        smtpUser: null,
        encryptedPassword: null,
        passwordIv: null,
        passwordTag: null,
      },
    });

    console.info(`[oauth:microsoft:connected] orgId=${organizationId} email=${email}`);
    return NextResponse.redirect(`${settingsUrl}?success=microsoft_connected`);
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message === "No organization")) {
      return NextResponse.redirect(`${settingsUrl}?error=unauthorized`);
    }
    console.error("[oauth:microsoft:callback] Unexpected error during Microsoft OAuth callback:", error);
    return NextResponse.redirect(`${settingsUrl}?error=unexpected_callback_error`);
  }
}

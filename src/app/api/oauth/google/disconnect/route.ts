import { NextResponse } from "next/server";
import { requireOrgUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const settingsUrl = `${appUrl}/dashboard/settings`;

  try {
    // 1. Authenticate user and validate tenant
    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    if (!organizationId) {
      console.error("[oauth:disconnect] User has no active organization");
      return NextResponse.redirect(`${settingsUrl}?error=no_organization`);
    }

    // 2. Retrieve existing integration
    const integration = await prisma.emailIntegration.findUnique({
      where: { organizationId },
    });

    if (!integration) {
      console.error("[oauth:disconnect] No Gmail integration found to disconnect");
      return NextResponse.redirect(`${settingsUrl}?error=not_connected`);
    }

    // 3. Revoke Google OAuth token (Optional cleanup)
    try {
      const response = await fetch(`https://oauth2.googleapis.com/revoke?token=${integration.refreshToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      if (!response.ok) {
        console.warn("[oauth:disconnect] Google revoke endpoint returned non-OK response:", response.status);
      }
    } catch (revokeError) {
      console.warn("[oauth:disconnect] Failed to reach Google revoke endpoint. Proceeding with local disconnect.", revokeError);
    }

    // 4. Delete integration from database
    await prisma.emailIntegration.delete({
      where: { organizationId },
    });

    return NextResponse.redirect(`${settingsUrl}?success=gmail_disconnected`);
  } catch (error) {
    console.error("[oauth:disconnect] Unexpected error during Google OAuth disconnect:", error);
    return NextResponse.redirect(`${settingsUrl}?error=disconnect_failed`);
  }
}

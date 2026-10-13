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
      console.error("[oauth:microsoft:disconnect] User has no active organization");
      return NextResponse.redirect(`${settingsUrl}?error=no_organization`);
    }

    // 2. Retrieve existing integration
    const integration = await prisma.emailIntegration.findUnique({
      where: { organizationId },
    });

    if (!integration || integration.provider !== "microsoft") {
      console.warn("[oauth:microsoft:disconnect] No active Microsoft integration found to disconnect");
      return NextResponse.redirect(`${settingsUrl}?error=not_connected`);
    }

    // 3. Delete integration from database (removes encrypted credentials)
    await prisma.emailIntegration.delete({
      where: { organizationId },
    });

    console.info(`[oauth:microsoft:disconnected] orgId=${organizationId} email=${integration.email}`);
    return NextResponse.redirect(`${settingsUrl}?success=microsoft_disconnected`);
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message === "No organization")) {
      return NextResponse.redirect(`${settingsUrl}?error=unauthorized`);
    }
    console.error("[oauth:microsoft:disconnect] Unexpected error during Microsoft OAuth disconnect:", error);
    return NextResponse.redirect(`${settingsUrl}?error=disconnect_failed`);
  }
}

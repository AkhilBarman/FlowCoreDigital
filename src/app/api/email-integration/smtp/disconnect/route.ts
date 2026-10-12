import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    const existing = await prisma.emailIntegration.findUnique({
      where: { organizationId },
    });

    if (!existing) {
      return NextResponse.json({ error: "No email integration found to disconnect" }, { status: 404 });
    }

    // Atomically delete integration to remove encrypted credentials
    await prisma.emailIntegration.delete({
      where: { organizationId },
    });

    console.info(`[email-integration:disconnected] orgId=${organizationId} previousProvider=${existing.provider}`);

    return NextResponse.json({
      success: true,
      message: "Email integration disconnected successfully",
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "Unauthorized" || err.message === "No organization")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("[api:email-integration:smtp:disconnect] Unexpected error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

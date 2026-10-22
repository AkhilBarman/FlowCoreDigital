import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";
import { autoCloseExpiredFollowups } from "@/lib/followup-processor";

export async function GET() {
  try {
    const user = await requireOrgUser();

    // Ensure any leads past the 24h post-Follow-up #2 window are auto-closed to NOT_INTERESTED
    await autoCloseExpiredFollowups(user.organizationId).catch((err) => {
      console.error("[api:leads:get] Error running autoCloseExpiredFollowups:", err);
    });

    const leads = await prisma.lead.findMany({
      where: { organizationId: user.organizationId },
      include: {
        followups: {
          orderBy: { sequenceDay: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return NextResponse.json({ leads });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    const status = message === "No organization" ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }
}

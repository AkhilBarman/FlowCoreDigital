import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";

export async function GET() {
  try {
    const user = await requireOrgUser();
    const leads = await prisma.lead.findMany({
      where: { organizationId: user.organizationId },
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

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";
import { LeadStatus } from "@prisma/client";

export const runtime = "nodejs";

export async function GET(req: Request) {
  // Secure Make.com API authentication
  const apiKey = req.headers.get("x-api-key");

  if (apiKey !== process.env.MAKE_API_KEY) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  let organizationId: string | null = null;

  // Try Make.com organization header first
  const organizationName = req.headers.get(
    "x-flowcore-organization-name"
  );

  if (organizationName) {
    const org = await prisma.organization.findFirst({
      where: {
        name: organizationName,
      },
    });

    if (!org) {
      return NextResponse.json(
        { error: "Invalid organization name" },
        { status: 401 }
      );
    }

    organizationId = org.id;
  } else {
    // Fallback to dashboard logged-in user auth
    try {
      const user = await requireOrgUser();
      organizationId = user.organizationId;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unauthorized";

      const status =
        message === "No organization" ? 403 : 401;

      return NextResponse.json(
        { error: message },
        { status }
      );
    }
  }

  try {
    const now = new Date();
    const day1Cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
    const day3Cutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000); // 48 hours ago

    const leads = await prisma.lead.findMany({
      where: {
        organizationId,
        automationActive: true,
        status: {
          in: [LeadStatus.NEW_LEAD, LeadStatus.CONTACTED],
        },
        OR: [
          // Day 1 Follow-up: 24h old, stage 0
          {
            followUpStage: 0,
            createdAt: {
              lt: day1Cutoff,
            },
          },
          // Day 3 Follow-up: 48h since last follow-up, stage 1
          {
            followUpStage: 1,
            lastFollowUpAt: {
              lt: day3Cutoff,
            },
          },// redeploy trigger
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        followUpStage: true,
        createdAt: true,
        lastFollowUpAt: true,
        organizationId: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      leads,
    });
  } catch (error) {
    console.error("Error fetching pending followups:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

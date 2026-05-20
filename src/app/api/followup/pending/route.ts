import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LeadStatus } from "@prisma/client";

export async function GET(req: Request) {
  try {
    // API key validation
    const apiKey =
      new URL(req.url).searchParams.get("apiKey");

    if (apiKey !== process.env.MAKE_API_KEY) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Organization name from query params
    const organizationName =
      new URL(req.url).searchParams.get(
        "organizationName"
      );

    if (!organizationName) {
      return NextResponse.json(
        { error: "Organization name required" },
        { status: 400 }
      );
    }

    // Find organization
    const organization =
      await prisma.organization.findFirst({
        where: {
          name: organizationName,
        },
      });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Time calculations
    const now = new Date();

    const day1Cutoff = new Date(
      now.getTime() - 24 * 60 * 60 * 1000
    );

    const day3Cutoff = new Date(
      now.getTime() - 48 * 60 * 60 * 1000
    );

    // Fetch eligible leads
    const leads = await prisma.lead.findMany({
      where: {
        organizationId: organization.id,

        automationActive: true,

        status: {
          in: [
            LeadStatus.NEW_LEAD,
            LeadStatus.CONTACTED,
          ],
        },

        OR: [
          // Day 1 followup
          {
            followUpStage: 0,
            createdAt: {
              lt: day1Cutoff,
            },
          },

          // Day 3 followup
          {
            followUpStage: 1,
            lastFollowUpAt: {
              lt: day3Cutoff,
            },
          },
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
      },

      orderBy: {
        createdAt: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    console.error(
      "Pending followups error:",
      error
    );

    return NextResponse.json(
      {
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
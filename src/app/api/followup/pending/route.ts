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


    // Time calculations
    const now = new Date();
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

    const day1Cutoff = new Date(now.getTime() - ONE_DAY_MS);
    const day3Cutoff = new Date(now.getTime() - TWO_DAYS_MS);

    // Fetch eligible leads
    const leads = await prisma.lead.findMany({
      where: {
        automationActive: true,
        status: {
          in: [
            LeadStatus.NEW_LEAD,
            LeadStatus.CONTACTED,
          ],
        },
        OR: [
          {
            followUpStage: 0,
            createdAt: {
              lte: day1Cutoff,
            },
          },
          {
            followUpStage: 1,
            lastFollowUpAt: {
              lte: day3Cutoff,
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
        automationActive: true,
        organization: {
          select: {
            name: true,
          },
        },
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
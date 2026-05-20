import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  req: Request,
  ctx: Params
) {
  try {
    // API key auth
    const apiKey =
      new URL(req.url).searchParams.get("apiKey");

    if (apiKey !== process.env.MAKE_API_KEY) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await ctx.params;

    const body = await req.json();

    const followUpStage =
      Number(body.followUpStage);

    const lead = await prisma.lead.update({
      where: {
        id,
      },

      data: {
        followUpStage,
        lastFollowUpAt: new Date(),

        ...(followUpStage >= 2 && {
          status: "NOT_INTERESTED",
          automationActive: false,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      lead,
    });
  } catch (error) {
    console.error(
      "Followup update error:",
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
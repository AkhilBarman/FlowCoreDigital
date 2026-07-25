import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { checkRateLimit, getClientIp, rateLimitExceededResponse, timingSafeCompare } from "@/lib/security";

type Params = {
  params: Promise<{ id: string }>;
};

const leadIdSchema = z.string().min(1).max(128);
const followupBodySchema = z.object({
  followUpStage: z.coerce.number().int().min(0).max(10),
});

export async function PATCH(
  req: Request,
  ctx: Params
) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`lead-followup-patch:${clientIp}`, 20, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

    // API key auth (Header first, fallback to query string for backward compat)
    const apiKey =
      req.headers.get("x-api-key") ||
      req.headers.get("x-make-api-key") ||
      new URL(req.url).searchParams.get("apiKey");

    const expectedKey = process.env.MAKE_API_KEY;

    if (!expectedKey || !timingSafeCompare(apiKey, expectedKey)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await ctx.params;
    const idParsed = leadIdSchema.safeParse(id);
    if (!idParsed.success) {
      return NextResponse.json({ error: "Invalid lead ID format" }, { status: 400 });
    }

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const bodyParsed = followupBodySchema.safeParse(json);
    if (!bodyParsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: bodyParsed.error.flatten() },
        { status: 400 }
      );
    }

    const { followUpStage } = bodyParsed.data;

    // Verify lead exists first
    const existingLead = await prisma.lead.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingLead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const lead = await prisma.lead.update({
      where: { id },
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
    console.error("Followup update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
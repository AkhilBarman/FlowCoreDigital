import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Params) {
  const { id } = await ctx.params;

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
    // Verify lead exists and belongs to organization
    const lead = await prisma.lead.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    // Update follow-up metadata
    const updated = await prisma.lead.update({
      where: { id },
      data: {
        followUpStage: {
          increment: 1,
        },
        followUpCount: {
          increment: 1,
        },
        lastFollowUpAt: new Date(),
      },
    });

    return NextResponse.json({ lead: updated });
  } catch (error) {
    console.error("Error updating lead follow-up:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

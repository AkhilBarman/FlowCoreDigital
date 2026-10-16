import { NextResponse } from "next/server";
import { syncAppUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { parseCustomStatusLabels, resolveAllStatusLabels } from "@/lib/custom-labels";
import { LeadStatus } from "@prisma/client";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await syncAppUser();
    if (!user || !user.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const org = await prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        id: true,
        businessType: true,
        customStatusLabels: true,
      },
    });

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    const labels = resolveAllStatusLabels(org.customStatusLabels, org.businessType);

    return NextResponse.json({
      success: true,
      labels,
      customLabels: parseCustomStatusLabels(org.customStatusLabels),
    });
  } catch (error) {
    console.error("[api:settings:status-labels:get] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await syncAppUser();
    if (!user || !user.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const rawLabels = body.labels;
    if (!rawLabels || typeof rawLabels !== "object") {
      return NextResponse.json({ error: "Missing 'labels' object" }, { status: 400 });
    }

    // Filter and sanitize allowed status keys
    const sanitized: Partial<Record<LeadStatus, string>> = {};
    const validStatuses: LeadStatus[] = [
      LeadStatus.NEW_LEAD,
      LeadStatus.CONTACTED,
      LeadStatus.JOINED,
      LeadStatus.NOT_INTERESTED,
    ];

    for (const status of validStatuses) {
      const val = (rawLabels as Record<string, unknown>)[status];
      if (typeof val === "string" && val.trim().length > 0) {
        sanitized[status] = val.trim().slice(0, 50); // limit length to 50 chars
      }
    }

    const updated = await prisma.organization.update({
      where: { id: user.organizationId },
      data: {
        customStatusLabels: sanitized,
      },
      select: {
        id: true,
        businessType: true,
        customStatusLabels: true,
      },
    });

    const labels = resolveAllStatusLabels(updated.customStatusLabels, updated.businessType);

    return NextResponse.json({
      success: true,
      labels,
      customLabels: parseCustomStatusLabels(updated.customStatusLabels),
    });
  } catch (error) {
    console.error("[api:settings:status-labels:put] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

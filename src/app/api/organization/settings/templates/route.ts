import { NextResponse } from "next/server";
import { syncAppUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { TemplateType } from "@prisma/client";
import { buildAIPrompt } from "@/lib/template-service";
import { parseCustomStatusLabels } from "@/lib/custom-labels";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await syncAppUser();
    if (!user || !user.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [org, templates] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: user.organizationId },
        select: {
          id: true,
          name: true,
          businessType: true,
          customStatusLabels: true,
        },
      }),
      prisma.emailTemplate.findMany({
        where: { organizationId: user.organizationId },
        select: {
          type: true,
          subject: true,
          body: true,
          updatedAt: true,
        },
      }),
    ]);

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    const templatesMap: Partial<Record<TemplateType, { subject: string; body: string; updatedAt: Date }>> = {};
    for (const t of templates) {
      templatesMap[t.type] = {
        subject: t.subject,
        body: t.body,
        updatedAt: t.updatedAt,
      };
    }

    const aiPrompt = buildAIPrompt(org.name, {
      businessType: org.businessType,
      statusLabels: parseCustomStatusLabels(org.customStatusLabels),
    });

    return NextResponse.json({
      success: true,
      templates: templatesMap,
      aiPrompt,
      organizationName: org.name,
      businessType: org.businessType,
    });
  } catch (error) {
    console.error("[api:settings:templates:get] Error:", error);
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

    const incomingTemplates = body.templates as Record<string, { subject?: string; body?: string }> | undefined;
    if (!incomingTemplates || typeof incomingTemplates !== "object") {
      return NextResponse.json({ error: "Missing 'templates' object" }, { status: 400 });
    }

    const validTypes: TemplateType[] = [
      TemplateType.WELCOME,
      TemplateType.FOLLOWUP_DAY_1,
      TemplateType.FOLLOWUP_DAY_3,
    ];

    const updates = [];

    for (const type of validTypes) {
      const entry = incomingTemplates[type];
      if (entry && typeof entry === "object") {
        const subject = typeof entry.subject === "string" ? entry.subject.trim().slice(0, 300) : "";
        const bodyText = typeof entry.body === "string" ? entry.body.trim().slice(0, 20000) : "";

        if (subject.length > 0 && bodyText.length > 0) {
          updates.push(
            prisma.emailTemplate.upsert({
              where: {
                organizationId_type: {
                  organizationId: user.organizationId,
                  type,
                },
              },
              create: {
                organizationId: user.organizationId,
                type,
                subject,
                body: bodyText,
              },
              update: {
                subject,
                body: bodyText,
              },
            })
          );
        }
      }
    }

    if (updates.length > 0) {
      await prisma.$transaction(updates);
    }

    const currentTemplates = await prisma.emailTemplate.findMany({
      where: { organizationId: user.organizationId },
      select: {
        type: true,
        subject: true,
        body: true,
        updatedAt: true,
      },
    });

    const templatesMap: Partial<Record<TemplateType, { subject: string; body: string; updatedAt: Date }>> = {};
    for (const t of currentTemplates) {
      templatesMap[t.type] = {
        subject: t.subject,
        body: t.body,
        updatedAt: t.updatedAt,
      };
    }

    return NextResponse.json({
      success: true,
      templates: templatesMap,
    });
  } catch (error) {
    console.error("[api:settings:templates:put] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { syncAppUser } from "@/lib/user-sync";
import { prisma } from "@/lib/prisma";
import { parseFormConfig, CustomFormField } from "@/lib/form-config";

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
        slug: true,
        businessType: true,
        formConfig: true,
      },
    });

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    const config = parseFormConfig(org.formConfig, org.businessType);

    return NextResponse.json({
      success: true,
      config,
      slug: org.slug,
    });
  } catch (error) {
    console.error("[api:settings:form-config:get] Error:", error);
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

    const rawConfig = body.config;
    if (!rawConfig || typeof rawConfig !== "object") {
      return NextResponse.json({ error: "Missing 'config' object" }, { status: 400 });
    }

    const c = rawConfig as Record<string, unknown>;

    // Clean & sanitize custom fields
    const sanitizedCustomFields: CustomFormField[] = [];
    if (Array.isArray(c.customFields)) {
      for (const item of c.customFields) {
        if (item && typeof item === "object") {
          const f = item as Record<string, unknown>;
          const rawId = typeof f.id === "string" ? f.id.trim() : "";
          const id = rawId.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 40);
          const label = typeof f.label === "string" ? f.label.trim().slice(0, 80) : "";
          const type = (["text", "textarea", "select", "date"].includes(String(f.type))
            ? f.type
            : "text") as CustomFormField["type"];

          if (id && label) {
            sanitizedCustomFields.push({
              id,
              label,
              type,
              placeholder: typeof f.placeholder === "string" ? f.placeholder.trim().slice(0, 100) : undefined,
              required: Boolean(f.required),
              options:
                type === "select" && Array.isArray(f.options)
                  ? f.options.filter((o): o is string => typeof o === "string" && o.trim().length > 0).slice(0, 20)
                  : undefined,
            });
          }
        }
      }
    }

    // Clean & sanitize services
    const sanitizedServices: string[] = [];
    if (Array.isArray(c.services)) {
      for (const s of c.services) {
        if (typeof s === "string" && s.trim().length > 0) {
          sanitizedServices.push(s.trim().slice(0, 100));
        }
      }
    }

    const sanitizedConfig = {
      title: typeof c.title === "string" ? c.title.trim().slice(0, 120) : undefined,
      subtitle: typeof c.subtitle === "string" ? c.subtitle.trim().slice(0, 250) : undefined,
      buttonText: typeof c.buttonText === "string" ? c.buttonText.trim().slice(0, 60) : undefined,
      services: sanitizedServices.length > 0 ? sanitizedServices : undefined,
      customFields: sanitizedCustomFields,
      primaryColor: typeof c.primaryColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(c.primaryColor.trim())
        ? c.primaryColor.trim()
        : undefined,
    };

    const updated = await prisma.organization.update({
      where: { id: user.organizationId },
      data: {
        formConfig: sanitizedConfig as object,
      },
      select: {
        id: true,
        slug: true,
        businessType: true,
        formConfig: true,
      },
    });

    const config = parseFormConfig(updated.formConfig, updated.businessType);

    return NextResponse.json({
      success: true,
      config,
      slug: updated.slug,
    });
  } catch (error) {
    console.error("[api:settings:form-config:put] Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

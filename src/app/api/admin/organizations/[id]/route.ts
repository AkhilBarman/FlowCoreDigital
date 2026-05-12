import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { patchOrganizationSchema } from "@/lib/validations";
import { requireSuperAdmin } from "@/lib/user-sync";
import { linkExistingUsersToOrganization } from "@/lib/org-membership";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Params) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchOrganizationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  const organization = await prisma.organization.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.ownerEmail !== undefined
        ? { ownerEmail: data.ownerEmail.trim().toLowerCase() }
        : {}),
      ...(data.allowedEmails !== undefined
        ? { allowedEmails: data.allowedEmails.map((e) => e.toLowerCase()) }
        : {}),
      ...(data.makeWebhookUrl !== undefined
        ? { makeWebhookUrl: data.makeWebhookUrl }
        : {}),
      ...(data.makeStopWebhookUrl !== undefined
        ? { makeStopWebhookUrl: data.makeStopWebhookUrl }
        : {}),
      ...(data.onboardingNotes !== undefined
        ? { onboardingNotes: data.onboardingNotes }
        : {}),
    },
  });

  await linkExistingUsersToOrganization(organization);

  return NextResponse.json({ organization });
}

export async function GET(_req: Request, ctx: Params) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;

  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      _count: { select: { leads: true, users: true, reports: true } },
    },
  });

  if (!organization) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ organization });
}

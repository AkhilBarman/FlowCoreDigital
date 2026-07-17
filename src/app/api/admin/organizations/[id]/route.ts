import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { patchOrganizationSchema } from "@/lib/validations";
import { requireSuperAdmin } from "@/lib/user-sync";
import { linkExistingUsersToOrganization } from "@/lib/org-membership";
import { mirrorFlowcoreClaimsToClerk } from "@/lib/clerk-claims-sync";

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
      ...(data.s1AutomationWebhookUrl !== undefined
        ? { s1AutomationWebhookUrl: data.s1AutomationWebhookUrl }
        : {}),
      ...(data.onboardingNotes !== undefined
        ? { onboardingNotes: data.onboardingNotes }
        : {}),
      ...(data.businessType !== undefined
        ? { businessType: data.businessType }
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

export async function DELETE(_req: Request, ctx: Params) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;

  try {
    const organization = await prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Get all users in the organization before deleting them
    const users = await prisma.user.findMany({
      where: { organizationId: id },
    });

    // Run DB deletion inside a transaction to ensure integrity
    await prisma.$transaction(async (tx) => {
      // 1. Delete users belonging to this organization
      await tx.user.deleteMany({
        where: { organizationId: id },
      });

      // 2. Delete the organization. This will cascade-delete Leads, FollowUps, and Reports.
      await tx.organization.delete({
        where: { id },
      });
    });

    // 3. Proactively sync Clerk publicMetadata to prevent stale organization sessions
    await Promise.allSettled(
      users.map((u) =>
        mirrorFlowcoreClaimsToClerk(u.clerkUserId, {
          flowcoreRole: "client",
          organizationId: null,
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting organization:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


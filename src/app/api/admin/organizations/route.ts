import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createOrganizationSchema } from "@/lib/validations";
import { requireSuperAdmin } from "@/lib/user-sync";
import { uniqueOrgSlug } from "@/lib/slug";
import { linkExistingUsersToOrganization } from "@/lib/org-membership";

export async function GET() {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { leads: true, users: true } },
    },
  });

  return NextResponse.json({ organizations });
}

export async function POST(req: Request) {
  try {
    await requireSuperAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createOrganizationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const allowedEmails = (data.allowedEmails ?? []).map((e) => e.toLowerCase());

  const org = await prisma.organization.create({
    data: {
      name: data.name.trim(),
      slug: uniqueOrgSlug(data.name),
      webhookSecret: randomBytes(24).toString("hex"),
      ownerEmail: data.ownerEmail.trim().toLowerCase(),
      allowedEmails,
      s1AutomationWebhookUrl: data.s1AutomationWebhookUrl ?? null,
      onboardingNotes: data.onboardingNotes ?? null,
      businessType: data.businessType,
      subscriptionPlan: data.subscriptionPlan ?? SubscriptionPlan.GROWTH,
      subscriptionStatus: data.subscriptionStatus ?? SubscriptionStatus.TRIAL,
      subscriptionStartedAt: data.subscriptionStartedAt ? new Date(data.subscriptionStartedAt) : new Date(),
      subscriptionExpiresAt: data.subscriptionExpiresAt ? new Date(data.subscriptionExpiresAt) : null,
      paymentDueAt: data.paymentDueAt ? new Date(data.paymentDueAt) : null,
    },
  });

  await linkExistingUsersToOrganization(org);

  return NextResponse.json({ organization: org }, { status: 201 });
}

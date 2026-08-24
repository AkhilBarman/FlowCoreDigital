import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeRequiredStatusTransition } from "@/lib/subscription";
import { timingSafeCompare } from "@/lib/security";
import { logSubscriptionAuditAction } from "@/lib/audit-log";

export const runtime = "nodejs";

/**
 * GET /api/cron/evaluate-subscriptions
 *
 * Automatically evaluates all non-SUSPENDED organizations and applies status
 * transitions based on date math. Safe to run multiple times (idempotent).
 *
 * Transitions applied:
 *   TRIAL       -> EXPIRED    (if subscriptionExpiresAt has passed)
 *   ACTIVE      -> EXPIRED    (if subscriptionExpiresAt has passed)
 *   PAST_DUE    -> SUSPENDED  (if pastDueSince + 5 days has passed)
 *   EXPIRED     -> SUSPENDED  (if subscriptionExpiresAt + 5 days has passed)
 *
 * SUSPENDED orgs are not touched — only Super Admin can reactivate them.
 *
 * Protected by CRON_SECRET (same as daily-reports).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!secret || !timingSafeCompare(bearer, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  // Fetch all non-SUSPENDED organizations with relevant subscription fields.
  // We explicitly exclude SUSPENDED since they need manual reactivation.
  const orgs = await prisma.organization.findMany({
    where: {
      subscriptionStatus: {
        not: "SUSPENDED",
      },
    },
    select: {
      id: true,
      name: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
      subscriptionStartedAt: true,
      subscriptionExpiresAt: true,
      paymentDueAt: true,
      pastDueSince: true,
      suspendedAt: true,
    },
  });

  const results: {
    orgId: string;
    orgName: string;
    previousStatus: string;
    newStatus: string;
  }[] = [];

  for (const org of orgs) {
    const transition = computeRequiredStatusTransition(org, now);

    if (!transition) continue;

    // Idempotency: only update if the status would actually change
    if (org.subscriptionStatus === transition.newStatus) continue;

    const updateData: Record<string, unknown> = {
      subscriptionStatus: transition.newStatus,
    };

    // Only set suspendedAt when first transitioning to SUSPENDED (don't overwrite existing)
    if (transition.setSuspendedAt && !org.suspendedAt) {
      updateData.suspendedAt = now;
    }

    await prisma.organization.update({
      where: { id: org.id },
      data: updateData,
    });

    logSubscriptionAuditAction({
      action: "SUBSCRIPTION_AUTO_EVALUATED",
      organizationId: org.id,
      adminEmail: "cron@system",
      metadata: {
        previousStatus: org.subscriptionStatus,
        newStatus: transition.newStatus,
        evaluatedAt: now.toISOString(),
        suspendedAt: transition.setSuspendedAt ? now.toISOString() : null,
      },
    });

    results.push({
      orgId: org.id,
      orgName: org.name,
      previousStatus: org.subscriptionStatus,
      newStatus: transition.newStatus,
    });
  }

  return NextResponse.json({
    ok: true,
    evaluatedAt: now.toISOString(),
    totalOrgsEvaluated: orgs.length,
    transitionsApplied: results.length,
    transitions: results,
  });
}

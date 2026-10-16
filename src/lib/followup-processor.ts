import { prisma } from "@/lib/prisma";
import { LeadStatus, FollowUpStatus } from "@prisma/client";
import { dispatchOrganizationEmail } from "@/lib/email-engine";
import {
  getTemplateContextForLead,
  generateDay1Followup,
  generateDay3Followup,
} from "@/config/emailTemplates";
import { renderCustomTemplate } from "@/lib/template-service";

export interface FollowupProcessingDetail {
  leadId: string;
  leadName: string;
  organizationId: string;
  stage: number;
  status: "sent" | "skipped" | "failed";
  reason?: string;
  messageId?: string;
}

export interface ProcessFollowupsResult {
  success: boolean;
  totalEligible: number;
  processed: number;
  sent: number;
  skipped: number;
  failed: number;
  details: FollowupProcessingDetail[];
}

/**
 * Core processor for automated lead follow-up emails.
 * Evaluates pending follow-ups, generates branded copy, delivers via tenant email integrations,
 * and increments lead sequence stages. Designed for execution by cron-jobs.org and Vercel Cron.
 */
export async function processDueFollowUps(): Promise<ProcessFollowupsResult> {
  const now = new Date();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

  const day1Cutoff = new Date(now.getTime() - ONE_DAY_MS);
  const day3Cutoff = new Date(now.getTime() - TWO_DAYS_MS);

  // Query all active leads currently due for Day 1 or Day 3 follow-ups
  const leads = await prisma.lead.findMany({
    where: {
      automationActive: true,
      email: { not: null },
      status: {
        in: [LeadStatus.NEW_LEAD, LeadStatus.CONTACTED],
      },
      OR: [
        {
          followUpStage: 0,
          createdAt: { lte: day1Cutoff },
        },
        {
          followUpStage: 1,
          lastFollowUpAt: { lte: day3Cutoff },
        },
      ],
    },
    include: {
      organization: {
        include: {
          emailIntegration: true,
          emailTemplates: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const result: ProcessFollowupsResult = {
    success: true,
    totalEligible: leads.length,
    processed: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    details: [],
  };

  for (const lead of leads) {
    result.processed++;

    if (!lead.email) {
      result.skipped++;
      result.details.push({
        leadId: lead.id,
        leadName: lead.name,
        organizationId: lead.organizationId,
        stage: lead.followUpStage,
        status: "skipped",
        reason: "Lead email missing",
      });
      continue;
    }

    const org = lead.organization;
    if (!org.emailIntegration) {
      result.skipped++;
      result.details.push({
        leadId: lead.id,
        leadName: lead.name,
        organizationId: lead.organizationId,
        stage: lead.followUpStage,
        status: "skipped",
        reason: "No email integration configured for organization",
      });
      continue;
    }

    try {
      const context = getTemplateContextForLead(lead);
      const customTemplates = org.emailTemplates || [];
      const customDay1 = customTemplates.find((t) => t.type === "FOLLOWUP_DAY_1");
      const customDay3 = customTemplates.find((t) => t.type === "FOLLOWUP_DAY_3");

      let subject = "";
      let bodyHtml = "";
      let bodyText = "";

      if (lead.followUpStage === 0) {
        const template = customDay1
          ? renderCustomTemplate(customDay1, context)
          : generateDay1Followup(context);
        subject = template.subject;
        bodyHtml = template.html;
        bodyText = template.text;
      } else if (lead.followUpStage === 1) {
        const template = customDay3
          ? renderCustomTemplate(customDay3, context)
          : generateDay3Followup(context);
        subject = template.subject;
        bodyHtml = template.html;
        bodyText = template.text;
      } else {
        result.skipped++;
        result.details.push({
          leadId: lead.id,
          leadName: lead.name,
          organizationId: lead.organizationId,
          stage: lead.followUpStage,
          status: "skipped",
          reason: `Follow-up stage ${lead.followUpStage} is already complete`,
        });
        continue;
      }

      // Dispatch follow-up email via tenant integration
      const dispatchResult = await dispatchOrganizationEmail({
        organizationId: org.id,
        orgName: org.name,
        toName: lead.name,
        toEmail: lead.email,
        subject,
        bodyHtml,
        bodyText,
      });

      const nextStage = lead.followUpStage + 1;
      const sequenceDay = lead.followUpStage === 0 ? 1 : 3;

      // Update lead and corresponding followUp item in an atomic transaction
      await prisma.$transaction(async (tx) => {
        await tx.lead.update({
          where: { id: lead.id },
          data: {
            followUpStage: nextStage,
            lastFollowUpAt: now,
            followUpCount: { increment: 1 },
            status: LeadStatus.CONTACTED,
            ...(nextStage >= 2 && {
              automationActive: false,
            }),
          },
        });

        await tx.followUp.updateMany({
          where: {
            leadId: lead.id,
            sequenceDay,
            status: FollowUpStatus.PENDING,
          },
          data: {
            status: FollowUpStatus.COMPLETED,
          },
        });
      });

      result.sent++;
      result.details.push({
        leadId: lead.id,
        leadName: lead.name,
        organizationId: lead.organizationId,
        stage: lead.followUpStage,
        status: "sent",
        messageId: dispatchResult.messageId,
      });

      console.info(
        `[followup:cron:sent] orgId=${org.id} leadId=${lead.id} stage=${lead.followUpStage}->${nextStage} email=${lead.email}`
      );
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      result.failed++;
      result.details.push({
        leadId: lead.id,
        leadName: lead.name,
        organizationId: lead.organizationId,
        stage: lead.followUpStage,
        status: "failed",
        reason: errMsg,
      });
      console.error(`[followup:cron:failed] leadId=${lead.id} error:`, errMsg);
    }
  }

  return result;
}

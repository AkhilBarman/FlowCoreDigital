import { FollowUpStatus, LeadStatus } from "@prisma/client";
import { addDays } from "date-fns";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { AUTOMATION_CANCEL_REASON, shouldStopFollowUpAutomations } from "@/lib/lead-rules";
import { applyLeadStatusPatch } from "@/lib/lead-patch";
import { triggerS1Automation } from "@/lib/s1-automation";
import { sendOwnerNewLeadEmail } from "@/lib/email";
import { upsertOrgReportForUtcDate } from "@/lib/reports-service";

const leadRowSelect = {
  id: true,
  organizationId: true,
  name: true,
  phone: true,
  email: true,
  serviceInterested: true,
  source: true,
  notes: true,
  customFields: true,
  status: true,
  joined: true,
  lastFollowUpAt: true,
  followUpStage: true,
  followUpCount: true,
  automationActive: true,
  createdAt: true,
  updatedAt: true,
  followups: {
    select: {
      id: true,
      sequenceDay: true,
      dueAt: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { sequenceDay: "asc" },
  },
} as const;

export type NewLeadInput = {
  organizationId: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  serviceInterested: string;
  source: string;
  notes?: string | null;
  customFields?: Record<string, unknown> | null;
  status?: LeadStatus;
  joined?: boolean;
};

function computeAutomationActive(data: {
  joined: boolean;
  status: LeadStatus;
}) {
  return !shouldStopFollowUpAutomations(data);
}

export async function createLeadPipeline(input: NewLeadInput) {
  const status = input.status ?? LeadStatus.NEW_LEAD;
  const joined = input.joined ?? false;

  const automationActive = computeAutomationActive({
    joined,
    status,
  });

  const lead = await prisma.$transaction(async (tx) => {
    const created = await tx.lead.create({
      data: {
        organizationId: input.organizationId,
        name: input.name,
        phone: input.phone,
        email: input.email,
        serviceInterested: input.serviceInterested,
        source: input.source,
        notes: input.notes ?? null,
        customFields: (input.customFields ?? {}) as object,
        status,
        joined,
        automationActive,
      },
    });

    if (automationActive) {
      const now = new Date();
      await tx.followUp.createMany({
        data: [
          {
            leadId: created.id,
            sequenceDay: 1,
            dueAt: addDays(now, 1),
            status: FollowUpStatus.PENDING,
          },
          {
            leadId: created.id,
            sequenceDay: 3,
            dueAt: addDays(now, 3),
            status: FollowUpStatus.PENDING,
          },
        ],
      });
    }

    return created;
  });

  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: lead.organizationId },
  });

  await Promise.allSettled([
    triggerS1Automation(org, lead),
    sendOwnerNewLeadEmail(org, lead),
  ]);

  await upsertOrgReportForUtcDate(lead.organizationId, new Date()).catch((e) => {
    console.error("[reports] upsert after lead create", e);
  });

  return lead;
}

export type LeadUpdateInput = {
  status?: LeadStatus;
  joined?: boolean;
  lastFollowUpAt?: Date | null;
};

export async function updateLeadForOrganization(
  organizationId: string,
  leadId: string,
  patch: LeadUpdateInput,
) {
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, organizationId },
    select: {
      id: true,
      status: true,
      joined: true,
      lastFollowUpAt: true,
      automationActive: true,
    },
  });
  if (!existing) return null;

  let nextStatus = patch.status ?? existing.status;
  let joined = patch.joined ?? existing.joined;

  if (patch.status !== undefined) {
    const derived = applyLeadStatusPatch(
      {
        status: existing.status,
        joined: existing.joined,
        automationActive: existing.automationActive,
      },
      patch.status,
    );
    nextStatus = derived.status;
    joined = derived.joined;
  }

  if (patch.joined !== undefined) {
    joined = patch.joined;
  }

  const automationActive = computeAutomationActive({
    joined,
    status: nextStatus,
  });

  const lastFollowUpAt =
    patch.lastFollowUpAt === undefined
      ? existing.lastFollowUpAt
      : patch.lastFollowUpAt;

  const lead = await prisma.$transaction(async (tx) => {
    const updated = await tx.lead.update({
      where: { id: leadId },
      data: {
        status: nextStatus,
        joined,
        lastFollowUpAt: lastFollowUpAt ?? undefined,
        automationActive,
      },
      select: leadRowSelect,
    });

    if (!automationActive) {
      await tx.followUp.updateMany({
        where: { leadId, status: FollowUpStatus.PENDING },
        data: {
          status: FollowUpStatus.CANCELLED,
          cancelledReason: AUTOMATION_CANCEL_REASON,
        },
      });
    }

    return updated;
  });

  after(() => {
    void upsertOrgReportForUtcDate(organizationId, new Date()).catch((e) => {
      console.error("[reports] upsert after lead update", e);
    });
  });

  return lead;
}

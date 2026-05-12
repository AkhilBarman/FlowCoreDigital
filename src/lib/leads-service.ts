import { FollowUpStatus, LeadStatus } from "@prisma/client";
import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { AUTOMATION_CANCEL_REASON, shouldStopFollowUpAutomations } from "@/lib/lead-rules";
import { notifyMakeAutomationStopped, notifyMakeNewLead } from "@/lib/make";
import { sendOwnerNewLeadEmail } from "@/lib/email";
import { upsertOrgReportForUtcDate } from "@/lib/reports-service";

export type NewLeadInput = {
  organizationId: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  serviceInterested: string;
  source: string;
  status?: LeadStatus;
  appointmentBooked?: boolean;
  joined?: boolean;
};

function computeAutomationActive(data: {
  appointmentBooked: boolean;
  joined: boolean;
  status: LeadStatus;
}) {
  return !shouldStopFollowUpAutomations(data);
}

export async function createLeadPipeline(input: NewLeadInput) {
  const status = input.status ?? LeadStatus.NEW_LEAD;
  const appointmentBooked = input.appointmentBooked ?? false;
  const joined = input.joined ?? false;

  const automationActive = computeAutomationActive({
    appointmentBooked,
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
        status,
        appointmentBooked,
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
    notifyMakeNewLead(org, lead),
    sendOwnerNewLeadEmail(org, lead),
  ]);

  await upsertOrgReportForUtcDate(lead.organizationId, new Date()).catch((e) => {
    console.error("[reports] upsert after lead create", e);
  });

  return lead;
}

export type LeadUpdateInput = {
  status?: LeadStatus;
  appointmentBooked?: boolean;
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
  });
  if (!existing) return null;

  const status = patch.status ?? existing.status;
  let appointmentBooked =
    patch.appointmentBooked ?? existing.appointmentBooked;
  let joined = patch.joined ?? existing.joined;
  if (status === LeadStatus.JOINED) {
    joined = true;
  }
  if (status === LeadStatus.APPOINTMENT_BOOKED) {
    appointmentBooked = true;
  }

  const next = {
    status,
    appointmentBooked,
    joined,
    lastFollowUpAt:
      patch.lastFollowUpAt === undefined
        ? existing.lastFollowUpAt
        : patch.lastFollowUpAt,
  };

  const automationActive = computeAutomationActive({
    appointmentBooked: next.appointmentBooked,
    joined: next.joined,
    status: next.status,
  });

  const wasActive = existing.automationActive;

  const lead = await prisma.$transaction(async (tx) => {
    const updated = await tx.lead.update({
      where: { id: leadId },
      data: {
        status: next.status,
        appointmentBooked: next.appointmentBooked,
        joined: next.joined,
        lastFollowUpAt: next.lastFollowUpAt ?? undefined,
        automationActive,
      },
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

  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
  });

  if (wasActive && !automationActive) {
    await notifyMakeAutomationStopped(org, lead);
  }

  await upsertOrgReportForUtcDate(organizationId, new Date()).catch((e) => {
    console.error("[reports] upsert after lead update", e);
  });

  return lead;
}

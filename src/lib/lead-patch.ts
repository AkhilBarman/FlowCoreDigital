import { LeadStatus } from "@prisma/client";
import { shouldStopFollowUpAutomations } from "@/lib/lead-rules";

/** Mirrors status → flags + automation rules in `updateLeadForOrganization` (status-only patches). */
export function applyLeadStatusPatch<
  T extends {
    status: LeadStatus;
    joined: boolean;
    automationActive: boolean;
  },
>(lead: T, status: LeadStatus): T {
  let joined = lead.joined;

  switch (status) {
    case LeadStatus.NEW_LEAD:
    case LeadStatus.CONTACTED:
      joined = false;
      break;
    case LeadStatus.NOT_INTERESTED:
      joined = false;
      break;
    case LeadStatus.JOINED:
      joined = true;
      break;
    default:
      break;
  }

  const automationActive = !shouldStopFollowUpAutomations({
    joined,
    status,
  });

  return {
    ...lead,
    status,
    joined,
    automationActive,
  };
}

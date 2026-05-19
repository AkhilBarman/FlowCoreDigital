import { LeadStatus } from "@prisma/client";

export function shouldStopFollowUpAutomations(input: {
  joined: boolean;
  status: LeadStatus;
}): boolean {
  return (
    input.joined ||
    input.status === LeadStatus.JOINED ||
    input.status === LeadStatus.NOT_INTERESTED
  );
}

export const AUTOMATION_CANCEL_REASON = "CONVERTED_OR_BOOKED" as const;

import { LeadStatus } from "@prisma/client";

export function shouldStopFollowUpAutomations(input: {
  appointmentBooked: boolean;
  joined: boolean;
  status: LeadStatus;
}): boolean {
  return (
    input.appointmentBooked ||
    input.joined ||
    input.status === LeadStatus.JOINED
  );
}

export const AUTOMATION_CANCEL_REASON = "CONVERTED_OR_BOOKED" as const;

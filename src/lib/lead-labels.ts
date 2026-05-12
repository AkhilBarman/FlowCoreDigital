import { LeadStatus } from "@prisma/client";

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  NEW_LEAD: "New Lead",
  CONTACTED: "Contacted",
  APPOINTMENT_BOOKED: "Appointment Booked",
  JOINED: "Joined",
  NOT_INTERESTED: "Not Interested",
  FOLLOW_UP_PENDING: "Follow-Up Pending",
};

export const LEAD_STATUS_ORDER: LeadStatus[] = [
  LeadStatus.NEW_LEAD,
  LeadStatus.CONTACTED,
  LeadStatus.APPOINTMENT_BOOKED,
  LeadStatus.JOINED,
  LeadStatus.NOT_INTERESTED,
  LeadStatus.FOLLOW_UP_PENDING,
];

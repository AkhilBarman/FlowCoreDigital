import { LeadStatus } from "@prisma/client";

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  NEW_LEAD: "New Lead",
  CONTACTED: "Contacted",
  JOINED: "Joined",
  NOT_INTERESTED: "Not Interested",
  FOLLOW_UP_PENDING: "Follow-Up Pending",
};

export const LEAD_STATUS_ORDER: LeadStatus[] = [
  LeadStatus.NEW_LEAD,
  LeadStatus.CONTACTED,
  LeadStatus.JOINED,
  LeadStatus.NOT_INTERESTED,
  LeadStatus.FOLLOW_UP_PENDING,
];

/** Client dashboard status dropdown (subset of enum; automation follows status server-side). */
export const LEAD_STATUS_DROPDOWN_ORDER: LeadStatus[] = [
  LeadStatus.NEW_LEAD,
  LeadStatus.CONTACTED,
  LeadStatus.JOINED,
  LeadStatus.NOT_INTERESTED,
];

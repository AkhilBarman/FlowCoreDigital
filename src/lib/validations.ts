import { LeadStatus } from "@prisma/client";
import { z } from "zod";

export const inboundLeadSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.preprocess(
    (val) =>
      val === "" || val === null || val === undefined ? undefined : String(val).trim(),
    z.string().max(40).optional(),
  ),
  email: z.preprocess(
    (val) =>
      val === "" || val === null || val === undefined ? undefined : String(val).trim(),
    z.string().email().max(320).optional(),
  ),
  service: z.string().min(1).max(200),
  source: z.string().min(1).max(200).default("Website Form"),
});

export type InboundLeadPayload = z.infer<typeof inboundLeadSchema>;

export const createOrganizationSchema = z.object({
  name: z.string().min(1).max(120),
  ownerEmail: z.string().email(),
  allowedEmails: z.array(z.string().email()).optional(),
  makeWebhookUrl: z.string().url().optional().nullable(),
  makeStopWebhookUrl: z.string().url().optional().nullable(),
  onboardingNotes: z.string().max(2000).optional().nullable(),
});

export const patchOrganizationSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  ownerEmail: z.string().email().optional(),
  allowedEmails: z.array(z.string().email()).optional(),
  makeWebhookUrl: z.string().url().nullable().optional(),
  makeStopWebhookUrl: z.string().url().nullable().optional(),
  onboardingNotes: z.string().max(2000).nullable().optional(),
});

export const patchLeadSchema = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  appointmentBooked: z.boolean().optional(),
  joined: z.boolean().optional(),
  lastFollowUpAt: z.string().datetime().optional().nullable(),
});

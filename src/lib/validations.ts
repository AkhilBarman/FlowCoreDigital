import { LeadStatus, SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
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
  notes: z.string().max(3000).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  honeypot: z.string().max(100).optional(),
  elapsedMs: z.number().int().min(0).max(86400000).optional(),
  branding: z
    .object({
      primaryColor: z
        .string()
        .max(50)
        .regex(/^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9,.\s%]+\)$/i, "Invalid color format")
        .optional(),
      fontFamily: z.string().max(100).optional(),
      logoUrl: z
        .string()
        .url()
        .max(500)
        .refine((val) => /^https?:\/\//i.test(val), "Must use http or https")
        .optional(),
      backgroundColor: z
        .string()
        .max(50)
        .regex(/^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9,.\s%]+\)$/i, "Invalid color format")
        .optional(),
      textColor: z
        .string()
        .max(50)
        .regex(/^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9,.\s%]+\)$/i, "Invalid color format")
        .optional(),
    })
    .optional(),
});

export type InboundLeadPayload = z.infer<typeof inboundLeadSchema>;

/** Public browser/embed intake — org slug in body, no webhook secret. */
export const publicIntakeSchema = inboundLeadSchema.extend({
  organizationSlug: z.string().min(1).max(120),
});

export type PublicIntakePayload = z.infer<typeof publicIntakeSchema>;

export const createOrganizationSchema = z.object({
  name: z.string().min(1).max(120),
  ownerEmail: z.string().email(),
  allowedEmails: z.array(z.string().email()).optional(),
  s1AutomationWebhookUrl: z.string().url().optional().nullable(),
  onboardingNotes: z.string().max(2000).optional().nullable(),
  businessType: z.enum(["Gym", "Fitness_Studio", "General"]),
  subscriptionPlan: z.nativeEnum(SubscriptionPlan).optional(),
  subscriptionStatus: z.nativeEnum(SubscriptionStatus).optional(),
  subscriptionStartedAt: z.string().datetime().optional().nullable(),
  subscriptionExpiresAt: z.string().datetime().optional().nullable(),
  paymentDueAt: z.string().datetime().optional().nullable(),
});

export const patchOrganizationSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  ownerEmail: z.string().email().optional(),
  allowedEmails: z.array(z.string().email()).optional(),
  s1AutomationWebhookUrl: z.string().url().nullable().optional(),
  onboardingNotes: z.string().max(2000).nullable().optional(),
  businessType: z.enum(["Gym", "Fitness_Studio", "General"]).optional(),
  subscriptionPlan: z.nativeEnum(SubscriptionPlan).optional(),
  subscriptionStatus: z.nativeEnum(SubscriptionStatus).optional(),
});

export const patchLeadSchema = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  joined: z.boolean().optional(),
  lastFollowUpAt: z.string().datetime().optional().nullable(),
});

export const patchSubscriptionSchema = z.object({
  subscriptionPlan: z.nativeEnum(SubscriptionPlan).optional(),
  subscriptionStatus: z.nativeEnum(SubscriptionStatus).optional(),
  subscriptionStartedAt: z.string().datetime().optional().nullable(),
  subscriptionExpiresAt: z.string().datetime().optional().nullable(),
  paymentDueAt: z.string().datetime().optional().nullable(),
  pastDueSince: z.string().datetime().optional().nullable(),
  suspendedAt: z.string().datetime().optional().nullable(),
});

export const extendSubscriptionSchema = z.object({
  days: z.number().int().positive().optional().default(30),
});


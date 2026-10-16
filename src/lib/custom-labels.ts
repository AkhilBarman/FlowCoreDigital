import { LeadStatus } from "@prisma/client";
import { LEAD_STATUS_LABEL } from "@/lib/lead-labels";

export type CustomStatusLabels = Partial<Record<LeadStatus, string>>;

/**
 * Normalizes and extracts custom status labels from an organization's customStatusLabels JSON field.
 */
export function parseCustomStatusLabels(raw: unknown): CustomStatusLabels {
  if (!raw) return {};
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {};
    }
  }

  if (typeof parsed !== "object" || parsed === null) {
    return {};
  }

  const result: CustomStatusLabels = {};
  const validKeys = Object.keys(LEAD_STATUS_LABEL) as LeadStatus[];

  for (const key of validKeys) {
    const val = (parsed as Record<string, unknown>)[key];
    if (typeof val === "string" && val.trim().length > 0) {
      result[key] = val.trim();
    }
  }

  return result;
}

/**
 * Resolves the display label for a specific LeadStatus, checking custom status labels first
 * and falling back to default system labels.
 */
export function getOrganizationStatusLabel(
  status: LeadStatus,
  customLabelsRaw?: unknown,
  _businessType?: string | null
): string {
  const custom = parseCustomStatusLabels(customLabelsRaw);
  if (custom[status]) {
    return custom[status]!;
  }
  return LEAD_STATUS_LABEL[status] ?? status;
}

/**
 * Resolves all status labels as a complete dictionary for an organization.
 */
export function resolveAllStatusLabels(
  customLabelsRaw?: unknown,
  businessType?: string | null
): Record<LeadStatus, string> {
  const custom = parseCustomStatusLabels(customLabelsRaw);
  const result = { ...LEAD_STATUS_LABEL };

  for (const status of Object.keys(LEAD_STATUS_LABEL) as LeadStatus[]) {
    if (custom[status]) {
      result[status] = custom[status]!;
    }
  }

  return result;
}

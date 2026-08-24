export type SubscriptionAuditAction =
  | "SUBSCRIPTION_ACTIVATED"
  | "SUBSCRIPTION_EXTENDED"
  | "SUBSCRIPTION_MARKED_PAST_DUE"
  | "SUBSCRIPTION_SUSPENDED"
  | "SUBSCRIPTION_REACTIVATED"
  | "SUBSCRIPTION_UPDATED"
  | "SUBSCRIPTION_AUTO_EVALUATED";

export interface AuditLogPayload {
  action: SubscriptionAuditAction;
  organizationId: string;
  adminEmail: string;
  metadata?: Record<string, unknown>;
}

/**
 * Audit log helper for recording administrative subscription actions.
 * Never logs passwords, API keys, OAuth tokens, or secrets.
 */
export function logSubscriptionAuditAction({
  action,
  organizationId,
  adminEmail,
  metadata = {},
}: AuditLogPayload): void {
  const timestamp = new Date().toISOString();
  // Clean metadata to ensure no sensitive properties exist
  const safeMetadata = { ...metadata };
  delete safeMetadata.password;
  delete safeMetadata.apiKey;
  delete safeMetadata.accessToken;
  delete safeMetadata.refreshToken;
  delete safeMetadata.webhookSecret;

  console.log(
    JSON.stringify({
      type: "AUDIT_LOG",
      action,
      organizationId,
      adminEmail,
      timestamp,
      metadata: safeMetadata,
    })
  );
}

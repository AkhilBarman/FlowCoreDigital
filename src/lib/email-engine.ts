import { prisma } from "@/lib/prisma";
import { timingSafeCompare } from "@/lib/security";
import { decryptSmtpCredential } from "./email-crypto";
import { createSecureSmtpTransporter } from "./smtp-client";
import { validateSmtpDestination } from "./smtp-ssrf-guard";

export type AuthResult =
  | { ok: true; type: "global" }
  | { ok: true; type: "org"; orgId: string }
  | { ok: false };

/**
 * Validates the caller authentication for backend routes.
 * Supports both global MAKE_API_KEY matching and organization-specific webhook credentials.
 */
export async function validateSenderAuth(req: Request): Promise<AuthResult> {
  const url = new URL(req.url);
  const apiKeyQuery = url.searchParams.get("apiKey");

  const makeApiKey = process.env.MAKE_API_KEY;
  const apiKeyHeader =
    req.headers.get("x-make-api-key") ||
    req.headers.get("x-api-key") ||
    req.headers.get("Authorization")?.replace("Bearer ", "");

  // 1. Check global scheduler authentication key (Make.com Scheduler)
  if (
    makeApiKey &&
    ((apiKeyQuery && timingSafeCompare(apiKeyQuery, makeApiKey)) ||
      (apiKeyHeader && timingSafeCompare(apiKeyHeader, makeApiKey)))
  ) {
    return { ok: true, type: "global" };
  }

  // 2. Check organization webhook secret headers (Make.com instant webhooks)
  const slug = req.headers.get("x-flowcore-organization-slug");
  const secret = req.headers.get("x-flowcore-webhook-secret");

  if (slug && secret) {
    const org = await prisma.organization.findUnique({
      where: { slug },
      select: { id: true, webhookSecret: true },
    });
    if (org && timingSafeCompare(org.webhookSecret, secret)) {
      return { ok: true, type: "org", orgId: org.id };
    }
  }

  return { ok: false };
}

/**
 * Exchanges the Google OAuth refresh token for a fresh short-lived access token.
 */
export async function refreshGmailToken(
  integrationId: string,
  refreshToken: string
): Promise<string> {
  const tokenUrl = "https://oauth2.googleapis.com/token";

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google token refresh failed: ${response.status} - ${errText}`);
  }

  const data = await response.json();
  const nextAccessToken = data.access_token;

  if (!nextAccessToken) {
    throw new Error("No access token returned in refresh response");
  }

  // Save updated token to the database
  await prisma.emailIntegration.update({
    where: { id: integrationId },
    data: { accessToken: nextAccessToken },
  });

  return nextAccessToken;
}

/**
 * Builds a valid RFC 822 MIME message, base64url-encodes it, and sends it via the Gmail REST API.
 * Automatically catches expiration and attempts token renewal and retrying.
 */
export async function sendMailThroughGmail(
  integration: { id: string; accessToken: string; refreshToken: string },
  orgName: string,
  senderEmail: string,
  toName: string,
  toEmail: string,
  subject: string,
  bodyHtml: string
): Promise<string> {
  const subjectEncoded = `=?utf-8?B?${Buffer.from(subject).toString("base64")}?=`;
  const mimeParts = [
    `From: "${orgName}" <${senderEmail}>`,
    `To: "${toName}" <${toEmail}>`,
    `Subject: ${subjectEncoded}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "",
    bodyHtml,
  ];

  const mimeString = mimeParts.join("\r\n");
  const base64UrlSafe = Buffer.from(mimeString)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const sendUrl = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

  // 1. Initial attempt using existing access token
  let response = await fetch(sendUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${integration.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: base64UrlSafe }),
  });

  // 2. Handle token expiration transparently
  if (response.status === 401) {
    console.info(`[email:refresh] Token expired for integration ${integration.id}. Refreshing...`);
    const newAccessToken = await refreshGmailToken(integration.id, integration.refreshToken);

    // Retry request with fresh access token
    response = await fetch(sendUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${newAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: base64UrlSafe }),
    });
  }

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gmail API send failed with status ${response.status}: ${errBody}`);
  }

  const data = await response.json();
  return data.id; // Returns Google-assigned Message ID
}

/**
 * Sends an email using decrypted SMTP credentials and verified transport configuration.
 */
export async function sendMailThroughSmtp(
  integration: {
    id: string;
    email: string;
    smtpHost: string;
    smtpPort: number;
    smtpSecure: boolean;
    smtpUser: string;
    encryptedPassword: string;
    passwordIv: string;
    passwordTag: string;
  },
  orgName: string,
  toName: string,
  toEmail: string,
  subject: string,
  bodyHtml: string,
  bodyText?: string
): Promise<string> {
  // Validate SSRF guard before sending
  const ssrfCheck = await validateSmtpDestination(integration.smtpHost, integration.smtpPort);
  if (!ssrfCheck.allowed) {
    throw new Error(`SMTP dispatch blocked by SSRF policy: ${ssrfCheck.reason}`);
  }

  // Decrypt stored password
  const password = decryptSmtpCredential({
    ciphertext: integration.encryptedPassword,
    iv: integration.passwordIv,
    tag: integration.passwordTag,
  });

  const transporter = createSecureSmtpTransporter({
    host: integration.smtpHost,
    port: integration.smtpPort,
    secure: integration.smtpSecure,
    user: integration.smtpUser || integration.email,
    password,
  });

  try {
    const info = await transporter.sendMail({
      from: `"${orgName}" <${integration.email}>`,
      to: `"${toName}" <${toEmail}>`,
      subject,
      text: bodyText,
      html: bodyHtml,
    });

    return info.messageId;
  } finally {
    try {
      transporter.close();
    } catch {
      // Ignore cleanup error
    }
  }
}

/**
 * High-level provider-aware email dispatcher.
 * Selects the appropriate sending method (Gmail OAuth vs SMTP) for the organization.
 */
export async function dispatchOrganizationEmail(params: {
  organizationId: string;
  orgName: string;
  toName: string;
  toEmail: string;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
}): Promise<{ messageId: string; provider: string }> {
  const { organizationId, orgName, toName, toEmail, subject, bodyHtml, bodyText } = params;

  const integration = await prisma.emailIntegration.findUnique({
    where: { organizationId },
  });

  if (!integration) {
    throw new Error("Email integration not configured for this organization");
  }

  if (integration.provider === "gmail") {
    if (!integration.accessToken || !integration.refreshToken) {
      throw new Error("Gmail integration credentials are incomplete or revoked");
    }

    const messageId = await sendMailThroughGmail(
      {
        id: integration.id,
        accessToken: integration.accessToken,
        refreshToken: integration.refreshToken,
      },
      orgName,
      integration.email,
      toName,
      toEmail,
      subject,
      bodyHtml
    );

    return { messageId, provider: "gmail" };
  }

  // SMTP-based integration
  if (
    !integration.smtpHost ||
    !integration.smtpPort ||
    !integration.encryptedPassword ||
    !integration.passwordIv ||
    !integration.passwordTag
  ) {
    throw new Error("SMTP integration credentials or server settings are incomplete");
  }

  const messageId = await sendMailThroughSmtp(
    {
      id: integration.id,
      email: integration.email,
      smtpHost: integration.smtpHost,
      smtpPort: integration.smtpPort,
      smtpSecure: Boolean(integration.smtpSecure),
      smtpUser: integration.smtpUser || integration.email,
      encryptedPassword: integration.encryptedPassword,
      passwordIv: integration.passwordIv,
      passwordTag: integration.passwordTag,
    },
    orgName,
    toName,
    toEmail,
    subject,
    bodyHtml,
    bodyText
  );

  return { messageId, provider: integration.provider };
}

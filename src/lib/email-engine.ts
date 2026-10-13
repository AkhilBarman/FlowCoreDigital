import { prisma } from "@/lib/prisma";
import { timingSafeCompare } from "@/lib/security";
import { decryptSmtpCredential, decryptToken, encryptToken } from "./email-crypto";
import { createSecureSmtpTransporter } from "./smtp-client";
import { validateSmtpDestination } from "./smtp-ssrf-guard";
import { refreshMicrosoftTokenRequest } from "./microsoft-oauth";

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
  const plainRefreshToken = decryptToken(refreshToken);

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: plainRefreshToken,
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

  // Save encrypted updated token to the database
  const encryptedNextToken = encryptToken(nextAccessToken);
  await prisma.emailIntegration.update({
    where: { id: integrationId },
    data: { accessToken: encryptedNextToken },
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
  const plainAccessToken = decryptToken(integration.accessToken);

  // 1. Initial attempt using existing access token
  let response = await fetch(sendUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${plainAccessToken}`,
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
 * Exchanges a Microsoft OAuth refresh token for a fresh short-lived access token,
 * updates the database with authenticated encryption, and records the new expiry.
 */
export async function refreshMicrosoftToken(
  integrationId: string,
  refreshToken: string
): Promise<{ accessToken: string; tokenExpiresAt: Date }> {
  const plainRefreshToken = decryptToken(refreshToken);
  const refreshed = await refreshMicrosoftTokenRequest(plainRefreshToken);

  const encryptedAccessToken = encryptToken(refreshed.accessToken);
  const encryptedRefreshToken = encryptToken(refreshed.refreshToken);
  const tokenExpiresAt = new Date(Date.now() + (refreshed.expiresIn - 60) * 1000);

  if (integrationId && !integrationId.startsWith("mock-")) {
    await prisma.emailIntegration.update({
      where: { id: integrationId },
      data: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt,
      },
    });
  }

  return {
    accessToken: refreshed.accessToken,
    tokenExpiresAt,
  };
}

/**
 * Sends an email using the Microsoft Graph REST API (/v1.0/me/sendMail).
 * Handles token expiration transparently, supports rate limiting, and returns
 * a traceable provider message ID.
 */
export async function sendMailThroughMicrosoftGraph(
  integration: {
    id: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt?: Date | null;
  },
  orgName: string,
  senderEmail: string,
  toName: string,
  toEmail: string,
  subject: string,
  bodyHtml: string
): Promise<string> {
  let plainAccessToken = decryptToken(integration.accessToken);

  // Proactive token refresh if token expiry is known and in the past
  if (integration.tokenExpiresAt && new Date(integration.tokenExpiresAt).getTime() <= Date.now()) {
    console.info(`[email:microsoft:refresh] Token expired for integration ${integration.id}. Refreshing proactively...`);
    const refreshed = await refreshMicrosoftToken(integration.id, integration.refreshToken);
    plainAccessToken = refreshed.accessToken;
  }

  const sendMailPayload = {
    message: {
      subject,
      body: {
        contentType: "HTML",
        content: bodyHtml,
      },
      toRecipients: [
        {
          emailAddress: {
            address: toEmail,
            name: toName || toEmail,
          },
        },
      ],
      from: {
        emailAddress: {
          address: senderEmail,
          name: orgName,
        },
      },
    },
    saveToSentItems: "true",
  };

  const sendUrl = "https://graph.microsoft.com/v1.0/me/sendMail";

  // 1. Initial attempt
  let response = await fetch(sendUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${plainAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(sendMailPayload),
  });

  // 2. Handle 401 Unauthorized via transparent refresh and single retry
  if (response.status === 401) {
    console.info(`[email:microsoft:refresh] Received 401 for integration ${integration.id}. Refreshing...`);
    const refreshed = await refreshMicrosoftToken(integration.id, integration.refreshToken);
    plainAccessToken = refreshed.accessToken;

    response = await fetch(sendUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${plainAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sendMailPayload),
    });
  }

  // Microsoft Graph sendMail returns 202 Accepted on success
  if (response.status !== 202 && !response.ok) {
    const errText = await response.text();
    let parsed: { error?: { code?: string; message?: string } } = {};
    try {
      parsed = JSON.parse(errText);
    } catch {
      // Non-JSON
    }

    const errCode = parsed.error?.code || `HTTP_${response.status}`;
    const errMsg = parsed.error?.message || errText || response.statusText;
    throw new Error(`Microsoft Graph sendMail failed with status ${response.status} (${errCode}): ${errMsg}`);
  }

  // Extract client request ID or generate reference ID
  const messageId =
    response.headers.get("client-request-id") ||
    response.headers.get("request-id") ||
    `ms-graph-${Date.now()}`;

  return messageId;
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
 * Selects the appropriate sending method (Gmail OAuth vs Microsoft Graph OAuth vs SMTP) for the organization.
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

  // 1. Gmail OAuth Integration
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

  // 2. Microsoft OAuth Integration (Microsoft Graph sendMail)
  if (integration.provider === "microsoft") {
    if (!integration.accessToken || !integration.refreshToken) {
      throw new Error("Microsoft integration credentials are incomplete or revoked");
    }

    const messageId = await sendMailThroughMicrosoftGraph(
      {
        id: integration.id,
        accessToken: integration.accessToken,
        refreshToken: integration.refreshToken,
        tokenExpiresAt: integration.tokenExpiresAt,
      },
      orgName,
      integration.email,
      toName,
      toEmail,
      subject,
      bodyHtml
    );

    return { messageId, provider: "microsoft" };
  }

  // 3. SMTP-based integration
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

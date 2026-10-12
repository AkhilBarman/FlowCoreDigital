import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { validateSmtpDestination } from "./smtp-ssrf-guard";

export interface SmtpConnectionConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
}

export interface SmtpTestResult {
  success: boolean;
  messageId?: string;
  error?: string;
  errorCode?: string;
  details?: string;
}

/**
 * Classifies SMTP errors into safe, actionable messages without leaking credentials.
 */
export function classifySmtpError(err: unknown): { code: string; message: string } {
  const errorStr = (err instanceof Error ? err.message : String(err)).toLowerCase();

  if (errorStr.includes("invalid login") || errorStr.includes("authentication failed") || errorStr.includes("535") || errorStr.includes("badcredentials") || errorStr.includes("user and password not accepted")) {
    return {
      code: "AUTH_FAILED",
      message: "Authentication failed. Please verify your email address and password/app password. Many providers (Outlook, Yahoo, iCloud, Zoho) require an App-Specific Password.",
    };
  }

  if (errorStr.includes("etimedout") || errorStr.includes("connection timeout") || errorStr.includes("greeting timeout")) {
    return {
      code: "TIMEOUT",
      message: "Connection timed out while attempting to reach the SMTP server. Please verify the host and port settings.",
    };
  }

  if (errorStr.includes("econnrefused")) {
    return {
      code: "CONN_REFUSED",
      message: "Connection refused by the mail server. Ensure the SMTP server address and port (587 or 465) are correct.",
    };
  }

  if (errorStr.includes("enotfound") || errorStr.includes("getaddrinfo")) {
    return {
      code: "DNS_ERROR",
      message: "Could not resolve the SMTP server hostname. Please check that the server address is spelled correctly.",
    };
  }

  if (errorStr.includes("certificate") || errorStr.includes("self-signed") || errorStr.includes("tls") || errorStr.includes("ssl")) {
    return {
      code: "TLS_ERROR",
      message: "Secure TLS connection could not be established or the server's SSL certificate is invalid. Self-signed or untrusted certificates are rejected for security.",
    };
  }

  if (errorStr.includes("prohibited") || errorStr.includes("port 25") || errorStr.includes("ssrf")) {
    return {
      code: "SSRF_BLOCKED",
      message: "The requested SMTP server address or port was blocked by security policies. Connections to private, loopback, or metadata addresses are prohibited.",
    };
  }

  return {
    code: "SMTP_ERROR",
    message: "Unable to establish an authenticated connection with your email provider. Please verify your credentials and connection settings.",
  };
}

/**
 * Creates a configured Nodemailer Transporter with strict security settings:
 * - Minimum TLS 1.2
 * - Strict certificate verification (rejectUnauthorized: true)
 * - Strict connection and greeting timeouts (10 seconds)
 */
export function createSecureSmtpTransporter(config: SmtpConnectionConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure, // true for 465, false for 587
    auth: {
      user: config.user,
      pass: config.password,
    },
    tls: {
      rejectUnauthorized: true, // Never disable certificate verification
      minVersion: "TLSv1.2",
    },
    connectionTimeout: 10000, // 10s connection timeout
    greetingTimeout: 10000,   // 10s greeting timeout
    socketTimeout: 15000,     // 15s socket timeout
  });
}

/**
 * Predefined safe test email content. Arbitrary client-supplied bodies are never allowed.
 */
function getPredefinedTestEmailContent(orgName: string, recipientEmail: string) {
  const subject = `[Test Verification] FlowCore Email Integration Connected for ${orgName}`;
  const timestamp = new Date().toUTCString();

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827; margin-top: 0;">Email Integration Test Successful</h2>
      <p style="color: #374151; font-size: 15px; line-height: 1.5;">
        This is an automated test email sent from <strong>FlowCore Digital</strong> to verify your business email connection for <strong>${orgName}</strong>.
      </p>
      <div style="background-color: #f3f4f6; padding: 12px 16px; border-radius: 6px; margin: 16px 0; font-size: 13px; color: #4b5563;">
        <div><strong>Sender / Verified Mailbox:</strong> ${recipientEmail}</div>
        <div><strong>Timestamp:</strong> ${timestamp}</div>
        <div><strong>Status:</strong> Successfully accepted by your SMTP server for delivery</div>
      </div>
      <p style="color: #6b7280; font-size: 13px; line-height: 1.5; margin-bottom: 0;">
        FlowCore will now be able to dispatch your automated welcome emails and follow-ups through this account.
      </p>
    </div>
  `;

  const text = `FlowCore Email Integration Test Successful\n\n` +
    `This is an automated test email sent from FlowCore Digital to verify your business email connection for ${orgName}.\n\n` +
    `Sender / Verified Mailbox: ${recipientEmail}\n` +
    `Timestamp: ${timestamp}\n` +
    `Status: Successfully accepted by your SMTP server for delivery\n\n` +
    `FlowCore will now be able to dispatch your automated welcome emails and follow-ups through this account.`;

  return { subject, html, text };
}

/**
 * Validates the SMTP destination against SSRF, authenticates with the server,
 * and sends a safe predefined test email to the user's address.
 * Does not accept arbitrary message bodies.
 */
export async function verifyAndSendTestEmail(params: {
  config: SmtpConnectionConfig;
  recipientEmail: string;
  orgName: string;
}): Promise<SmtpTestResult> {
  const { config, recipientEmail, orgName } = params;

  // 1. SSRF destination validation
  const ssrfCheck = await validateSmtpDestination(config.host, config.port);
  if (!ssrfCheck.allowed) {
    return {
      success: false,
      errorCode: "SSRF_BLOCKED",
      error: ssrfCheck.reason || "Destination host or port is not permitted.",
    };
  }

  let transporter: Transporter | null = null;

  try {
    // 2. Create secure transporter
    transporter = createSecureSmtpTransporter(config);

    // 3. Test SMTP credentials and handshake with verify()
    await transporter.verify();

    // 4. Send predefined test message to the configured sender email
    const { subject, html, text } = getPredefinedTestEmailContent(orgName, recipientEmail);

    const info = await transporter.sendMail({
      from: `"${orgName}" <${config.user}>`,
      to: recipientEmail,
      subject,
      text,
      html,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (err) {
    const classified = classifySmtpError(err);
    console.error("[smtp:verify:failed]", {
      host: config.host,
      port: config.port,
      user: config.user,
      code: classified.code,
      details: err instanceof Error ? err.message : String(err),
    });

    return {
      success: false,
      errorCode: classified.code,
      error: classified.message,
      details: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (transporter) {
      try {
        transporter.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}

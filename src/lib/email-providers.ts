export interface ProviderConfig {
  id: string;
  name: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  requiresAppPassword: boolean;
  appPasswordGuideUrl?: string;
  guidanceText: string;
  domains: string[];
}

export const SUPPORTED_PROVIDERS: Record<string, ProviderConfig> = {
  outlook: {
    id: "outlook",
    name: "Microsoft 365 / Outlook",
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecure: false,
    requiresAppPassword: true,
    guidanceText:
      "Microsoft accounts require an App Password (if 2FA is active) or an account with SMTP AUTH enabled in Microsoft 365 admin center.",
    appPasswordGuideUrl: "https://support.microsoft.com/account-billing/how-to-get-and-use-app-passwords-5896ed9b-4263-e681-128a-a6f2979a7945",
    domains: ["outlook.com", "hotmail.com", "live.com", "msn.com", "office365.com"],
  },
  yahoo: {
    id: "yahoo",
    name: "Yahoo Mail",
    smtpHost: "smtp.mail.yahoo.com",
    smtpPort: 465,
    smtpSecure: true,
    requiresAppPassword: true,
    guidanceText:
      "Yahoo requires an App Password instead of your regular password. Generate one in Yahoo Account Security > Generate app password.",
    appPasswordGuideUrl: "https://help.yahoo.com/kb/generate-third-party-passwords-sln15241.html",
    domains: ["yahoo.com", "ymail.com", "rocketmail.com", "aol.com"],
  },
  icloud: {
    id: "icloud",
    name: "Apple iCloud Mail",
    smtpHost: "smtp.mail.me.com",
    smtpPort: 587,
    smtpSecure: false,
    requiresAppPassword: true,
    guidanceText:
      "Apple requires an App-Specific Password. Generate one at appleid.apple.com under Sign-In and Security > App-Specific Passwords.",
    appPasswordGuideUrl: "https://support.apple.com/HT204397",
    domains: ["icloud.com", "me.com", "mac.com"],
  },
  zoho: {
    id: "zoho",
    name: "Zoho Mail",
    smtpHost: "smtp.zoho.com",
    smtpPort: 465,
    smtpSecure: true,
    requiresAppPassword: true,
    guidanceText:
      "Zoho Mail requires an Application-Specific Password if Two-Factor Authentication is enabled on your account.",
    appPasswordGuideUrl: "https://www.zoho.com/mail/help/adminconsole/two-factor-authentication.html#alink5",
    domains: ["zoho.com", "zohomail.com"],
  },
  fastmail: {
    id: "fastmail",
    name: "Fastmail",
    smtpHost: "smtp.fastmail.com",
    smtpPort: 465,
    smtpSecure: true,
    requiresAppPassword: true,
    guidanceText:
      "Fastmail requires an App Password. Generate one in Fastmail Settings > Privacy & Security > Integrations.",
    appPasswordGuideUrl: "https://www.fastmail.help/hc/articles/360058752854-App-passwords",
    domains: ["fastmail.com", "fastmail.fm"],
  },
  sendgrid: {
    id: "sendgrid",
    name: "SendGrid",
    smtpHost: "smtp.sendgrid.net",
    smtpPort: 587,
    smtpSecure: false,
    requiresAppPassword: false,
    guidanceText:
      "Use 'apikey' as the username and your SendGrid API key with Mail Send permissions as the password.",
    domains: ["sendgrid.net", "sendgrid.com"],
  },
  gmail: {
    id: "gmail",
    name: "Google / Gmail",
    smtpHost: "smtp.gmail.com",
    smtpPort: 465,
    smtpSecure: true,
    requiresAppPassword: true,
    guidanceText:
      "Tip: For Google accounts, using the 1-click 'Connect Gmail' button above is recommended. To connect via SMTP, use a 16-character Google App Password (requires 2-Step Verification).",
    appPasswordGuideUrl: "https://support.google.com/accounts/answer/185833",
    domains: ["gmail.com", "googlemail.com"],
  },
  godaddy: {
    id: "godaddy",
    name: "GoDaddy Workspace Email",
    smtpHost: "smtpout.secureserver.net",
    smtpPort: 465,
    smtpSecure: true,
    requiresAppPassword: false,
    guidanceText:
      "GoDaddy Workspace Email uses smtpout.secureserver.net on port 465 (SSL). Use your full email address and email account password.",
    domains: ["secureserver.net"],
  },
};

export interface DetectionResult {
  isKnown: boolean;
  providerId: string;
  providerName: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  requiresAppPassword: boolean;
  guidanceText: string;
  appPasswordGuideUrl?: string;
  isGoogleNotice?: boolean;
}

/**
 * Normalizes and validates an email address.
 * Returns trimmed lowercase email if valid, or throws an Error.
 */
export function normalizeEmail(email: string): string {
  if (!email || typeof email !== "string") {
    throw new Error("Email address is required.");
  }

  const normalized = email.trim().toLowerCase();

  // Basic RFC 5322 validation regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  if (!emailRegex.test(normalized)) {
    throw new Error("Invalid email address format.");
  }

  return normalized;
}

/**
 * Extracts the domain name from an email address.
 */
export function getEmailDomain(email: string): string {
  const normalized = normalizeEmail(email);
  const parts = normalized.split("@");
  return parts[1] || "";
}

/**
 * Server-side provider detection from email domain.
 * Maps known domains to documented provider settings.
 * Returns graceful fallback for unknown/custom domains.
 */
export function detectProviderFromEmail(email: string): DetectionResult {
  const domain = getEmailDomain(email);

  // Check known registry
  for (const provider of Object.values(SUPPORTED_PROVIDERS)) {
    if (provider.domains.includes(domain)) {
      return {
        isKnown: true,
        providerId: provider.id,
        providerName: provider.name,
        smtpHost: provider.smtpHost,
        smtpPort: provider.smtpPort,
        smtpSecure: provider.smtpSecure,
        requiresAppPassword: provider.requiresAppPassword,
        guidanceText: provider.guidanceText,
        appPasswordGuideUrl: provider.appPasswordGuideUrl,
        isGoogleNotice: provider.id === "gmail",
      };
    }
  }

  // Graceful fallback for custom business domains
  return {
    isKnown: false,
    providerId: "custom_smtp",
    providerName: "Custom Domain / Other Provider",
    smtpHost: `smtp.${domain}`, // Reasonable default suggestion for custom domain
    smtpPort: 587,
    smtpSecure: false,
    requiresAppPassword: false,
    guidanceText:
      `Custom domain detected (${domain}). Please confirm your SMTP server address and port with your email hosting provider.`,
  };
}

/**
 * Enhanced asynchronous provider detection with live DNS MX inspection.
 * Accurately detects GoDaddy, Microsoft 365, Google Workspace, and Zoho
 * on custom branded business domains (e.g. user@airbornehrs.in).
 */
export async function detectProviderFromEmailAsync(email: string): Promise<DetectionResult> {
  const syncResult = detectProviderFromEmail(email);
  if (syncResult.isKnown) {
    return syncResult;
  }

  const domain = getEmailDomain(email);

  try {
    const dns = await import("dns");
    const records = await dns.promises.resolveMx(domain);
    const exchanges = records.map((r) => r.exchange.toLowerCase());

    // Check GoDaddy Workspace Email (e.g. smtp.secureserver.net, mailstore1.secureserver.net)
    if (exchanges.some((e) => e.includes("secureserver.net"))) {
      return {
        isKnown: true,
        providerId: "godaddy",
        providerName: "GoDaddy Workspace Email",
        smtpHost: "smtpout.secureserver.net",
        smtpPort: 465,
        smtpSecure: true,
        requiresAppPassword: false,
        guidanceText:
          "GoDaddy Workspace Email detected from domain MX records. Outgoing server is smtpout.secureserver.net on port 465 (SSL/TLS). Use your full email address and email password.",
      };
    }

    // Check Microsoft 365 (including GoDaddy M365, e.g. *.mail.protection.outlook.com)
    if (exchanges.some((e) => e.includes("outlook.com") || e.includes("office365.com"))) {
      return {
        isKnown: true,
        providerId: "outlook",
        providerName: "Microsoft 365 / Outlook",
        smtpHost: "smtp.office365.com",
        smtpPort: 587,
        smtpSecure: false,
        requiresAppPassword: true,
        guidanceText:
          "Microsoft 365 detected from domain MX records. Use smtp.office365.com on port 587 with STARTTLS (or connect 1-click via Microsoft OAuth).",
        appPasswordGuideUrl:
          "https://support.microsoft.com/account-billing/how-to-get-and-use-app-passwords-5896ed9b-4263-e681-128a-a6f2979a7945",
      };
    }

    // Check Google Workspace (e.g. aspmx.l.google.com)
    if (exchanges.some((e) => e.includes("google.com") || e.includes("googlemail.com"))) {
      return {
        isKnown: true,
        providerId: "gmail",
        providerName: "Google Workspace",
        smtpHost: "smtp.gmail.com",
        smtpPort: 465,
        smtpSecure: true,
        requiresAppPassword: true,
        isGoogleNotice: true,
        guidanceText:
          "Google Workspace detected from domain MX records. We recommend using the 1-click 'Connect Gmail' option above, or generate a 16-character App Password.",
        appPasswordGuideUrl: "https://support.google.com/accounts/answer/185833",
      };
    }

    // Check Zoho Mail (e.g. mx.zoho.com, mx2.zoho.com, mx.zoho.in)
    if (exchanges.some((e) => e.includes("zoho.com") || e.includes("zoho.in") || e.includes("zoho.eu"))) {
      return {
        isKnown: true,
        providerId: "zoho",
        providerName: "Zoho Mail",
        smtpHost: "smtp.zoho.com",
        smtpPort: 465,
        smtpSecure: true,
        requiresAppPassword: true,
        guidanceText:
          "Zoho Mail detected from domain MX records. Requires an Application-Specific Password if Two-Factor Authentication is enabled.",
        appPasswordGuideUrl:
          "https://www.zoho.com/mail/help/adminconsole/two-factor-authentication.html#alink5",
      };
    }
  } catch {
    // DNS resolution failure or no MX records; fallback gracefully
  }

  return syncResult;
}

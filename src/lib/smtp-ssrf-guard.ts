import dns from "dns";
import net from "net";

/**
 * Permitted secure SMTP ports:
 * 465  - Implicit SSL/TLS (SMTPS)
 * 587  - STARTTLS (Standard mail submission)
 * 2525 - Common alternate submission port for transactional email providers
 *
 * Port 25 is explicitly forbidden because it is unencrypted by default,
 * subject to cloud provider blocks, and vulnerable to open relay exploitation.
 */
export const ALLOWED_SMTP_PORTS = [465, 587, 2525] as const;

/**
 * List of known verified public provider hostnames that are pre-vetted.
 */
export const VERIFIED_PROVIDER_HOSTS = new Set<string>([
  "smtp.office365.com",
  "smtp.mail.yahoo.com",
  "smtp.mail.me.com",
  "smtp.zoho.com",
  "smtp.zoho.eu",
  "smtp.fastmail.com",
  "smtp.sendgrid.net",
  "smtp.mailgun.org",
  "smtp.postmarkapp.com",
  "smtp.gmail.com",
  "smtpout.secureserver.net",
  "smtpout.asia.secureserver.net",
  "smtp.zeptmail.com",
  "smtp.sendinblue.com",
  "smtp.brevo.com",
  "smtp.mailtrap.io",
  "smtp.elasticemail.com",
  "smtp.pepipost.com",
]);

/**
 * Checks if an IPv4 address belongs to a private, loopback, link-local, or reserved range.
 */
export function isProhibitedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Malformed IPv4 is prohibited
  }

  const [b0, b1] = parts;

  // 0.0.0.0/8 (Current network)
  if (b0 === 0) return true;

  // 10.0.0.0/8 (Private-Use Networks, RFC 1918)
  if (b0 === 10) return true;

  // 100.64.0.0/10 (Shared Address Space / CGNAT, RFC 6598)
  if (b0 === 100 && b1 >= 64 && b1 <= 127) return true;

  // 127.0.0.0/8 (Loopback, RFC 1122)
  if (b0 === 127) return true;

  // 169.254.0.0/16 (Link-Local, RFC 3927 - includes AWS/GCP/Azure metadata 169.254.169.254)
  if (b0 === 169 && b1 === 254) return true;

  // 172.16.0.0/12 (Private-Use Networks, RFC 1918)
  if (b0 === 172 && b1 >= 16 && b1 <= 31) return true;

  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (b0 === 192 && b1 === 0 && parts[2] === 0) return true;

  // 192.0.2.0/24 (Documentation / TEST-NET-1)
  if (b0 === 192 && b1 === 0 && parts[2] === 2) return true;

  // 192.168.0.0/16 (Private-Use Networks, RFC 1918)
  if (b0 === 192 && b1 === 168) return true;

  // 198.18.0.0/15 (Network Interconnect Device Benchmark)
  if (b0 === 198 && (b1 === 18 || b1 === 19)) return true;

  // 198.51.100.0/24 (Documentation / TEST-NET-2)
  if (b0 === 198 && b1 === 51 && parts[2] === 100) return true;

  // 203.0.113.0/24 (Documentation / TEST-NET-3)
  if (b0 === 203 && b1 === 0 && parts[2] === 113) return true;

  // 224.0.0.0/4 (Multicast, RFC 5771)
  if (b0 >= 224 && b0 <= 239) return true;

  // 240.0.0.0/4 (Reserved for Future Use, RFC 1112)
  if (b0 >= 240) return true;

  // 255.255.255.255 (Limited Broadcast)
  if (parts.every((p) => p === 255)) return true;

  return false;
}

/**
 * Checks if an IPv6 address belongs to a private, loopback, link-local, or reserved range.
 */
export function isProhibitedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();

  // ::1 (Loopback)
  if (normalized === "::1" || normalized === "0:0:0:0:0:0:0:1") return true;

  // :: (Unspecified)
  if (normalized === "::" || normalized === "0:0:0:0:0:0:0:0") return true;

  // IPv4-mapped IPv6 (::ffff:w.x.y.z)
  if (normalized.startsWith("::ffff:") || normalized.startsWith("0:0:0:0:0:ffff:")) {
    const ipv4Part = normalized.split(":").pop();
    if (ipv4Part && net.isIPv4(ipv4Part)) {
      return isProhibitedIpv4(ipv4Part);
    }
    return true;
  }

  // fc00::/7 (Unique Local Address, ULA)
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;

  // fe80::/10 (Link-Local Unicast)
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;

  // ff00::/8 (Multicast)
  if (normalized.startsWith("ff")) return true;

  // 2001:db8::/32 (Documentation)
  if (normalized.startsWith("2001:db8:") || normalized.startsWith("2001:0db8:")) return true;

  return false;
}

/**
 * Checks whether an IP address (IPv4 or IPv6) is prohibited.
 */
export function isProhibitedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    return isProhibitedIpv4(ip);
  }
  if (net.isIPv6(ip)) {
    return isProhibitedIpv6(ip);
  }
  return true; // Not a valid IP address
}

/**
 * Validates hostname format using standard domain name rules (RFC 1123).
 */
export function isValidHostnameFormat(hostname: string): boolean {
  if (typeof hostname !== "string" || hostname.length === 0 || hostname.length > 253) {
    return false;
  }

  // Reject IP addresses directly specified as hostnames if they are prohibited
  if (net.isIP(hostname)) {
    return !isProhibitedIp(hostname);
  }

  // Reject local names without dots (e.g. "localhost", "internal-server", "metadata")
  if (!hostname.includes(".")) {
    return false;
  }

  // Reject cloud metadata keywords or local suffixes
  const lower = hostname.toLowerCase();
  if (
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".corp") ||
    lower.endsWith(".lan") ||
    lower.endsWith(".home")
  ) {
    return false;
  }

  // Standard FQDN regex
  const fqdnPattern = /^(?=.{1,253}$)(?!-)[A-Za-z0-9-_]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-_]{1,63}(?<!-))*\.?$/;
  return fqdnPattern.test(hostname);
}

export interface SmtpDestinationValidationResult {
  allowed: boolean;
  reason?: string;
  resolvedIps?: string[];
}

/**
 * Validates destination hostname and port against SSRF constraints:
 * 1. Checks port against permitted SMTP ports (465, 587, 2525).
 * 2. Validates hostname syntax.
 * 3. Resolves DNS to check all destination IP addresses against prohibited IP ranges (including cloud metadata).
 * 4. Ensures no DNS rebinding or private network destinations can be contacted.
 */
export async function validateSmtpDestination(
  host: string,
  port: number
): Promise<SmtpDestinationValidationResult> {
  const trimmedHost = host.trim().toLowerCase();

  // 1. Port validation
  if (!ALLOWED_SMTP_PORTS.includes(port as typeof ALLOWED_SMTP_PORTS[number])) {
    return {
      allowed: false,
      reason: `Port ${port} is not allowed. Only secure submission ports ${ALLOWED_SMTP_PORTS.join(", ")} are supported. Port 25 is prohibited.`,
    };
  }

  // 2. Direct IP check
  if (net.isIP(trimmedHost)) {
    if (isProhibitedIp(trimmedHost)) {
      return {
        allowed: false,
        reason: `Connection to private, loopback, or prohibited IP address ${trimmedHost} is prohibited.`,
      };
    }
    return {
      allowed: true,
      resolvedIps: [trimmedHost],
    };
  }

  // 3. Syntax validation for domain names
  if (!isValidHostnameFormat(trimmedHost)) {
    return {
      allowed: false,
      reason: `Invalid or disallowed hostname: "${trimmedHost}". Destination must be a valid public domain name.`,
    };
  }

  // Fast-path: Pre-verified known provider hostnames are safe
  if (VERIFIED_PROVIDER_HOSTS.has(trimmedHost)) {
    return {
      allowed: true,
    };
  }

  // 4. DNS resolution check (resolve all A and AAAA records)
  try {
    const lookupResults = await dns.promises.lookup(trimmedHost, { all: true });

    if (!lookupResults || lookupResults.length === 0) {
      return {
        allowed: false,
        reason: `Could not resolve hostname "${trimmedHost}". Please check the SMTP server address.`,
      };
    }

    const resolvedIps = lookupResults.map((r) => r.address);

    for (const ip of resolvedIps) {
      if (isProhibitedIp(ip)) {
        return {
          allowed: false,
          reason: `Hostname "${trimmedHost}" resolves to prohibited or internal address ${ip}.`,
          resolvedIps,
        };
      }
    }

    return {
      allowed: true,
      resolvedIps,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      allowed: false,
      reason: `DNS lookup failed for "${trimmedHost}": ${message}`,
    };
  }
}

/**
 * Validates an external HTTP/HTTPS webhook destination URL against SSRF attacks
 * (blocks loopback, AWS/GCP metadata 169.254.169.254, internal IPs, and non-standard schemes).
 */
export async function validateWebhookUrl(rawUrl: string): Promise<{ allowed: boolean; reason?: string }> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { allowed: false, reason: "Webhook URL must use http or https protocol" };
    }

    const host = parsed.hostname.toLowerCase();
    if (net.isIP(host)) {
      if (isProhibitedIp(host)) {
        return { allowed: false, reason: `Target IP ${host} is prohibited (private or reserved)` };
      }
      return { allowed: true };
    }

    if (!isValidHostnameFormat(host)) {
      return { allowed: false, reason: `Disallowed hostname syntax: ${host}` };
    }

    if (VERIFIED_PROVIDER_HOSTS.has(host)) {
      return { allowed: true };
    }

    const lookupResults = await dns.promises.lookup(host, { all: true });
    if (!lookupResults || lookupResults.length === 0) {
      return { allowed: false, reason: `Could not resolve hostname "${host}"` };
    }

    for (const res of lookupResults) {
      if (isProhibitedIp(res.address)) {
        return { allowed: false, reason: `Hostname resolves to prohibited IP ${res.address}` };
      }
    }

    return { allowed: true };
  } catch {
    return { allowed: false, reason: "Invalid webhook URL format" };
  }
}

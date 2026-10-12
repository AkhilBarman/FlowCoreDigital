import {
  isProhibitedIpv4,
  isProhibitedIpv6,
  isProhibitedIp,
  isValidHostnameFormat,
  validateSmtpDestination,
  ALLOWED_SMTP_PORTS,
} from "../smtp-ssrf-guard";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export async function runSmtpSsrfGuardTests() {
  console.log("Running SMTP SSRF & Network Guard Tests...");

  // 1. Prohibited IPv4 addresses
  {
    const prohibitedIpv4 = [
      "127.0.0.1",       // Loopback
      "127.10.20.30",   // Loopback block
      "10.0.0.1",       // Private 10.0.0.0/8
      "10.255.255.255", // Private 10.0.0.0/8
      "172.16.0.1",     // Private 172.16.0.0/12
      "172.31.255.255", // Private 172.16.0.0/12
      "192.168.1.1",    // Private 192.168.0.0/16
      "169.254.169.254",// Cloud metadata endpoint (AWS, GCP, Azure)
      "169.254.1.1",    // Link-local
      "0.0.0.0",        // Current network
      "100.64.0.1",     // CGNAT
      "224.0.0.1",      // Multicast
      "240.0.0.1",      // Reserved
    ];

    for (const ip of prohibitedIpv4) {
      assert(isProhibitedIpv4(ip) === true, `IPv4 ${ip} must be prohibited`);
      assert(isProhibitedIp(ip) === true, `isProhibitedIp(${ip}) must be true`);
    }

    // Allowed public IPv4
    const allowedIpv4 = ["8.8.8.8", "1.1.1.1", "205.251.192.0", "52.96.0.1"];
    for (const ip of allowedIpv4) {
      assert(isProhibitedIpv4(ip) === false, `Public IPv4 ${ip} must not be prohibited`);
      assert(isProhibitedIp(ip) === false, `isProhibitedIp(${ip}) must be false`);
    }

    console.log("✓ IPv4 prohibition checks passed (including AWS/GCP metadata 169.254.169.254)");
  }

  // 2. Prohibited IPv6 addresses
  {
    const prohibitedIpv6 = [
      "::1",
      "0:0:0:0:0:0:0:1",
      "::",
      "fe80::1",              // Link-local
      "fc00::1",              // ULA
      "fd12:3456:789a::1",    // ULA
      "ff02::1",              // Multicast
      "::ffff:127.0.0.1",     // IPv4-mapped loopback
      "::ffff:169.254.169.254"// IPv4-mapped metadata
    ];

    for (const ip of prohibitedIpv6) {
      assert(isProhibitedIpv6(ip) === true, `IPv6 ${ip} must be prohibited`);
      assert(isProhibitedIp(ip) === true, `isProhibitedIp(${ip}) must be true`);
    }

    // Allowed public IPv6
    const allowedIpv6 = ["2606:4700:4700::1111", "2001:4860:4860::8888"];
    for (const ip of allowedIpv6) {
      assert(isProhibitedIpv6(ip) === false, `Public IPv6 ${ip} must not be prohibited`);
    }

    console.log("✓ IPv6 prohibition checks passed (including ULA, link-local, and mapped IPv4)");
  }

  // 3. Port restrictions
  {
    assert(ALLOWED_SMTP_PORTS.includes(465), "Port 465 (SMTPS) must be allowed");
    assert(ALLOWED_SMTP_PORTS.includes(587), "Port 587 (STARTTLS) must be allowed");
    assert(!ALLOWED_SMTP_PORTS.includes(25 as unknown as typeof ALLOWED_SMTP_PORTS[number]), "Port 25 (plaintext/relay risk) must be prohibited");
    assert(!ALLOWED_SMTP_PORTS.includes(80 as unknown as typeof ALLOWED_SMTP_PORTS[number]), "Port 80 must be prohibited");
    assert(!ALLOWED_SMTP_PORTS.includes(22 as unknown as typeof ALLOWED_SMTP_PORTS[number]), "Port 22 must be prohibited");

    const port25Check = await validateSmtpDestination("smtp.office365.com", 25);
    assert(port25Check.allowed === false, "Connecting to port 25 must be rejected");
    assert(port25Check.reason?.includes("Port 25 is prohibited") === true, "Clear reason given for port 25");

    console.log("✓ SMTP port enforcement passed");
  }

  // 4. Hostname format validation
  {
    assert(isValidHostnameFormat("smtp.office365.com") === true, "smtp.office365.com is valid");
    assert(isValidHostnameFormat("mail.example.org") === true, "mail.example.org is valid");

    // Invalid or internal names
    assert(isValidHostnameFormat("localhost") === false, "localhost is rejected");
    assert(isValidHostnameFormat("internal-smtp") === false, "unqualified name is rejected");
    assert(isValidHostnameFormat("server.local") === false, ".local domain is rejected");
    assert(isValidHostnameFormat("metadata.internal") === false, ".internal domain is rejected");
    assert(isValidHostnameFormat("127.0.0.1") === false, "loopback IP as hostname is rejected");
    assert(isValidHostnameFormat("169.254.169.254") === false, "metadata IP as hostname is rejected");

    console.log("✓ Hostname format and internal destination syntax rejection passed");
  }

  // 5. Pre-verified known providers fast path
  {
    const verifiedCheck = await validateSmtpDestination("smtp.office365.com", 587);
    assert(verifiedCheck.allowed === true, "smtp.office365.com:587 is allowed");

    const yahooCheck = await validateSmtpDestination("smtp.mail.yahoo.com", 465);
    assert(yahooCheck.allowed === true, "smtp.mail.yahoo.com:465 is allowed");

    console.log("✓ Pre-verified provider allowlist fast-path passed");
  }

  // 6. Prohibited loopback destination validation
  {
    const loopbackCheck = await validateSmtpDestination("127.0.0.1", 587);
    assert(loopbackCheck.allowed === false, "127.0.0.1 destination is blocked");
    assert(loopbackCheck.reason?.includes("prohibited") === true, "Reason specifies prohibited");

    console.log("✓ Direct prohibited IP destination validation passed");
  }

  console.log("ALL SMTP SSRF GUARD TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runSmtpSsrfGuardTests().catch((err) => {
    console.error("SSRF Guard Tests failed:", err);
    process.exit(1);
  });
}

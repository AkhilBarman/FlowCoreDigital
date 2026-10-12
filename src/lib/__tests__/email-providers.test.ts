import {
  normalizeEmail,
  getEmailDomain,
  detectProviderFromEmail,
} from "../email-providers";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export function runEmailProviderTests() {
  console.log("Running Email Provider Detection & Validation Tests...");

  // 1. Email normalization
  {
    assert(normalizeEmail("  User@Example.COM  ") === "user@example.com", "Trims and lowercases");
    assert(normalizeEmail("first.last+tag@sub.domain.co.uk") === "first.last+tag@sub.domain.co.uk", "Handles subdomains and tags");

    // Invalid formats
    const invalidEmails = ["", "invalid", "@nodomain.com", "user@", "user@.com", "user@domain..com"];
    for (const invalid of invalidEmails) {
      let caught = false;
      try {
        normalizeEmail(invalid);
      } catch {
        caught = true;
      }
      assert(caught === true, `Invalid email "${invalid}" must throw an error`);
    }

    console.log("✓ Email normalization and syntax validation passed");
  }

  // 2. Domain extraction
  {
    assert(getEmailDomain("test@company.com") === "company.com", "Extracts simple domain");
    assert(getEmailDomain("john@mail.outlook.com") === "mail.outlook.com", "Extracts subdomain");
    console.log("✓ Email domain extraction passed");
  }

  // 3. Known provider detection
  {
    // Microsoft / Outlook
    const outlook = detectProviderFromEmail("user@outlook.com");
    assert(outlook.isKnown === true, "outlook.com is known");
    assert(outlook.providerId === "outlook", "providerId is outlook");
    assert(outlook.smtpHost === "smtp.office365.com", "Host is smtp.office365.com");
    assert(outlook.smtpPort === 587, "Port is 587");
    assert(outlook.smtpSecure === false, "Secure is false (STARTTLS)");
    assert(outlook.requiresAppPassword === true, "Requires app password");

    const hotmail = detectProviderFromEmail("user@hotmail.com");
    assert(hotmail.providerId === "outlook", "hotmail.com maps to outlook");

    // Yahoo
    const yahoo = detectProviderFromEmail("user@yahoo.com");
    assert(yahoo.isKnown === true, "yahoo.com is known");
    assert(yahoo.providerId === "yahoo", "providerId is yahoo");
    assert(yahoo.smtpHost === "smtp.mail.yahoo.com", "Host is smtp.mail.yahoo.com");
    assert(yahoo.smtpPort === 465, "Port is 465");
    assert(yahoo.smtpSecure === true, "Secure is true (SSL)");

    // Apple iCloud
    const icloud = detectProviderFromEmail("user@icloud.com");
    assert(icloud.isKnown === true, "icloud.com is known");
    assert(icloud.providerId === "icloud", "providerId is icloud");
    assert(icloud.smtpHost === "smtp.mail.me.com", "Host is smtp.mail.me.com");
    assert(icloud.smtpPort === 587, "Port is 587");

    // Zoho
    const zoho = detectProviderFromEmail("user@zoho.com");
    assert(zoho.isKnown === true, "zoho.com is known");
    assert(zoho.smtpHost === "smtp.zoho.com", "Host is smtp.zoho.com");
    assert(zoho.smtpPort === 465, "Port is 465");

    // Fastmail
    const fastmail = detectProviderFromEmail("user@fastmail.com");
    assert(fastmail.isKnown === true, "fastmail.com is known");
    assert(fastmail.smtpHost === "smtp.fastmail.com", "Host is smtp.fastmail.com");

    // SendGrid
    const sendgrid = detectProviderFromEmail("user@sendgrid.net");
    assert(sendgrid.isKnown === true, "sendgrid.net is known");
    assert(sendgrid.smtpHost === "smtp.sendgrid.net", "Host is smtp.sendgrid.net");

    // Gmail (notice of 1-click OAuth)
    const gmail = detectProviderFromEmail("user@gmail.com");
    assert(gmail.isKnown === true, "gmail.com is known");
    assert(gmail.isGoogleNotice === true, "isGoogleNotice is true");

    console.log("✓ All verified provider mappings passed (Outlook, Yahoo, iCloud, Zoho, Fastmail, SendGrid, Gmail)");
  }

  // 4. Custom domain fallback
  {
    const custom = detectProviderFromEmail("info@apexfitness.co");
    assert(custom.isKnown === false, "Custom domain is not marked as known");
    assert(custom.providerId === "custom_smtp", "providerId is custom_smtp");
    assert(custom.smtpHost === "smtp.apexfitness.co", "Suggests smtp.<domain>");
    assert(custom.smtpPort === 587, "Default port is 587");
    assert(custom.guidanceText.includes("apexfitness.co"), "Guidance mentions custom domain");
    console.log("✓ Custom domain fallback passed");
  }

  console.log("ALL EMAIL PROVIDER TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runEmailProviderTests();
}

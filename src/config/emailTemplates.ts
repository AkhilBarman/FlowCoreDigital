import type { Lead, Organization } from "@prisma/client";

export interface OrganizationBranding {
  primaryColor?: string; // Hex color (e.g. "#4F46E5")
  logoUrl?: string;      // Optional URL to organization logo
  footerText?: string;   // Custom organization info (address, phone, tagline)
  fontFamily?: string;   // Custom typography font-family
}

export type BusinessType =
  | "Gym"
  | "Fitness Studio"
  | "Salon"
  | "Real Estate"
  | "Clinic"
  | "General";

export interface EmailTemplateContext {
  leadName: string;
  serviceInterested: string;
  organizationName: string;
  organizationBranding?: OrganizationBranding;
  businessType?: BusinessType;
}

export interface EmailTemplateOutput {
  subject: string;
  html: string;
  text: string;
}

/**
 * TemplateDefinition contract:
 *
 * - subject(orgName, service): returns the email subject line.
 * - body(leadName, orgName, service): returns the raw HTML body FRAGMENT only
 *     (no greeting, no sign-off — those are injected by wrapHtmlLayout).
 * - text(leadName, orgName, service): returns the plain-text body FRAGMENT only
 *     (no greeting, no sign-off — those are injected by wrapTextLayout).
 *
 * This is the single source of truth for all email content.
 * Both wrapHtmlLayout and wrapTextLayout own the structural envelope
 * (greeting, divider, sign-off, footer) so templates never duplicate them.
 */
interface TemplateDefinition {
  subject: (orgName: string, service: string) => string;
  body: (leadName: string, orgName: string, service: string) => string;
  text: (leadName: string, orgName: string, service: string) => string;
}

interface IndustryTemplateContent {
  welcome: TemplateDefinition;
  day1Followup: TemplateDefinition;
  day3Followup: TemplateDefinition;
}

/**
 * Industry-specific templates mapping.
 * Each industry implements tailored copy for Welcome, Day 1 Followup, and Day 3 Followup.
 *
 * IMPORTANT: body() and text() closures contain BODY CONTENT ONLY.
 * The greeting ("Hello {name},") and sign-off ("Best regards, The X Team")
 * are injected exclusively by wrapHtmlLayout() and wrapTextLayout() respectively.
 * Never add them inside these closures — that is the bug this file was refactored to fix.
 */
export const industryTemplates: Record<BusinessType, IndustryTemplateContent> = {
  // ─────────────────────────────────────────────────────────────────────────
  // GYM
  // ─────────────────────────────────────────────────────────────────────────
  Gym: {
    welcome: {
      subject: (orgName) => `Get ready to crush your fitness goals at ${orgName}!`,
      body: (_leadName, orgName, service) =>
        `Thank you for checking out <strong>${orgName}</strong>!<br/><br/>` +
        `We received your inquiry regarding our <strong>${service}</strong> programs. Our coaches are ready to help you unlock your full potential.<br/><br/>` +
        `Let's schedule a brief tour of our facility and grab a free guest pass for you. What day and time work best for you this week?`,
      text: (_leadName, orgName, service) =>
        `Thank you for checking out ${orgName}!\n\n` +
        `We received your inquiry regarding our ${service} programs. Our coaches are ready to help you unlock your full potential.\n\n` +
        `Let's schedule a brief tour of our facility and grab a free guest pass for you. What day and time work best for you this week?`,
    },
    day1Followup: {
      subject: (orgName) => `Ready for your first workout at ${orgName}?`,
      body: (_leadName, orgName, service) =>
        `I wanted to quickly check in! Are you ready to come by <strong>${orgName}</strong> for your free tour or trial workout?<br/><br/>` +
        `Let me know if you have any questions about our <strong>${service}</strong> programs, or what times work best for your schedule.`,
      text: (_leadName, orgName, service) =>
        `I wanted to quickly check in! Are you ready to come by ${orgName} for your free tour or trial workout?\n\n` +
        `Let me know if you have any questions about our ${service} programs, or what times work best for your schedule.`,
    },
    day3Followup: {
      subject: (orgName) => `Your guest pass is waiting at ${orgName}`,
      body: (_leadName, orgName, service) =>
        `Checking back in. I know life gets busy, but I wanted to make sure you got your guest pass for <strong>${service}</strong> at <strong>${orgName}</strong>.<br/><br/>` +
        `Reply to this email and let me know if you want to book a tour or get started with a trainer.`,
      text: (_leadName, orgName, service) =>
        `Checking back in. I know life gets busy, but I wanted to make sure you got your guest pass for ${service} at ${orgName}.\n\n` +
        `Reply to this email and let me know if you want to book a tour or get started with a trainer.`,
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // FITNESS STUDIO
  // ─────────────────────────────────────────────────────────────────────────
  "Fitness Studio": {
    welcome: {
      subject: (orgName) => `Welcome to ${orgName}! Let's book your first class`,
      body: (_leadName, orgName, service) =>
        `Thanks for reaching out to <strong>${orgName}</strong>!<br/><br/>` +
        `We're absolutely thrilled you're interested in our <strong>${service}</strong> classes. Our studio is built around community, movement, and wellness.<br/><br/>` +
        `We would love to get you booked into your first trial session. Do you have any prior experience, or are you looking to start fresh?`,
      text: (_leadName, orgName, service) =>
        `Thanks for reaching out to ${orgName}!\n\n` +
        `We're absolutely thrilled you're interested in our ${service} classes. Our studio is built around community, movement, and wellness.\n\n` +
        `We would love to get you booked into your first trial session. Do you have any prior experience, or are you looking to start fresh?`,
    },
    day1Followup: {
      subject: (orgName) => `Which class at ${orgName} are you thinking of trying?`,
      body: (_leadName, orgName, service) =>
        `Checking in! We have several <strong>${service}</strong> sessions coming up this week at <strong>${orgName}</strong>.<br/><br/>` +
        `Would you like me to reserve a spot for you to try one out? Let me know if you have any questions about the class level or schedule.`,
      text: (_leadName, orgName, service) =>
        `Checking in! We have several ${service} sessions coming up this week at ${orgName}.\n\n` +
        `Would you like me to reserve a spot for you to try one out? Let me know if you have any questions about the class level or schedule.`,
    },
    day3Followup: {
      subject: (orgName) => `Find your flow at ${orgName}`,
      body: (_leadName, _orgName, service) =>
        `Just a quick final check-in. Our <strong>${service}</strong> classes tend to fill up quickly, but I'd love to help you reserve your first spot.<br/><br/>` +
        `Let me know if you're still interested or if there's any other class format you'd like to try!`,
      text: (_leadName, _orgName, service) =>
        `Just a quick final check-in. Our ${service} classes tend to fill up quickly, but I'd love to help you reserve your first spot.\n\n` +
        `Let me know if you're still interested or if there's any other class format you'd like to try!`,
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SALON
  // ─────────────────────────────────────────────────────────────────────────
  Salon: {
    welcome: {
      subject: (orgName) => `Welcome to ${orgName}! Let's pamper you`,
      body: (_leadName, orgName, service) =>
        `Thank you for contacting <strong>${orgName}</strong>!<br/><br/>` +
        `We received your inquiry regarding our <strong>${service}</strong> services. Our team of skilled specialists is dedicated to bringing your personal vision to life.<br/><br/>` +
        `Let's find a convenient time for your appointment. Do you have a preferred day of the week?`,
      text: (_leadName, orgName, service) =>
        `Thank you for contacting ${orgName}!\n\n` +
        `We received your inquiry regarding our ${service} services. Our team of skilled specialists is dedicated to bringing your personal vision to life.\n\n` +
        `Let's find a convenient time for your appointment. Do you have a preferred day of the week?`,
    },
    day1Followup: {
      subject: (orgName, service) => `Ready to book your ${service} at ${orgName}?`,
      body: (_leadName, _orgName, service) =>
        `Checking in to see if you'd like to schedule your <strong>${service}</strong> service. Our booking calendar for this week is filling up quickly, but we'd love to fit you in.<br/><br/>` +
        `What day or time works best for you?`,
      text: (_leadName, _orgName, service) =>
        `Checking in to see if you'd like to schedule your ${service} service. Our booking calendar for this week is filling up quickly, but we'd love to fit you in.\n\n` +
        `What day or time works best for you?`,
    },
    day3Followup: {
      subject: (orgName) => `Treat yourself at ${orgName}`,
      body: (_leadName, orgName, service) =>
        `Just following up on your inquiry about <strong>${service}</strong>. We pride ourselves on delivering a premium, relaxing experience at <strong>${orgName}</strong>.<br/><br/>` +
        `Let me know if you have any questions or if you're ready to secure a booking.`,
      text: (_leadName, orgName, service) =>
        `Just following up on your inquiry about ${service}. We pride ourselves on delivering a premium, relaxing experience at ${orgName}.\n\n` +
        `Let me know if you have any questions or if you're ready to secure a booking.`,
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // REAL ESTATE
  // ─────────────────────────────────────────────────────────────────────────
  "Real Estate": {
    welcome: {
      subject: (orgName) => `Thank you for inquiring with ${orgName}`,
      body: (_leadName, orgName, service) =>
        `Thank you for reaching out to <strong>${orgName}</strong>.<br/><br/>` +
        `We received your inquiry regarding <strong>${service}</strong>. Our agents are analyzing the latest market trends and listings to help you find your dream property or maximize your investment.<br/><br/>` +
        `We will be in touch shortly. In the meantime, feel free to reply with any specific requirements you have.`,
      text: (_leadName, orgName, service) =>
        `Thank you for reaching out to ${orgName}.\n\n` +
        `We received your inquiry regarding ${service}. Our agents are analyzing the latest market trends and listings to help you find your dream property or maximize your investment.\n\n` +
        `We will be in touch shortly. In the meantime, feel free to reply with any specific requirements you have.`,
    },
    day1Followup: {
      subject: (orgName, service) => `New listings & updates for ${service}`,
      body: (_leadName, _orgName, service) =>
        `Quickly checking in! I'm compiling a curated selection of properties matching your interest in <strong>${service}</strong>.<br/><br/>` +
        `Would you be open to a brief call to discuss your budget, timeline, and neighborhood preferences so I can tailor these options?`,
      text: (_leadName, _orgName, service) =>
        `Quickly checking in! I'm compiling a curated selection of properties matching your interest in ${service}.\n\n` +
        `Would you be open to a brief call to discuss your budget, timeline, and neighborhood preferences so I can tailor these options?`,
    },
    day3Followup: {
      subject: (orgName) => `Property search check-in: ${orgName}`,
      body: (_leadName, _orgName, service) =>
        `Just wanted to follow up. The real estate market moves quickly, and I want to ensure you don't miss out on prime opportunities for <strong>${service}</strong>.<br/><br/>` +
        `Let me know if you'd like to schedule a quick phone chat or view any active listings this week.`,
      text: (_leadName, _orgName, service) =>
        `Just wanted to follow up. The real estate market moves quickly, and I want to ensure you don't miss out on prime opportunities for ${service}.\n\n` +
        `Let me know if you'd like to schedule a quick phone chat or view any active listings this week.`,
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // CLINIC
  // ─────────────────────────────────────────────────────────────────────────
  Clinic: {
    welcome: {
      subject: (orgName) => `Welcome to ${orgName} - Consultation Inquiry`,
      body: (_leadName, orgName, service) =>
        `Thank you for choosing <strong>${orgName}</strong>.<br/><br/>` +
        `We have received your consultation inquiry regarding <strong>${service}</strong>. Our clinical team is dedicated to providing high-quality, personalized healthcare services.<br/><br/>` +
        `Our coordinator will review your information and contact you shortly to schedule your appointment.`,
      text: (_leadName, orgName, service) =>
        `Thank you for choosing ${orgName}.\n\n` +
        `We have received your consultation inquiry regarding ${service}. Our clinical team is dedicated to providing high-quality, personalized healthcare services.\n\n` +
        `Our coordinator will review your information and contact you shortly to schedule your appointment.`,
    },
    day1Followup: {
      subject: (orgName) => `Scheduling your consultation at ${orgName}`,
      body: (_leadName, orgName, service) =>
        `Checking in regarding your request for <strong>${service}</strong> at <strong>${orgName}</strong>. We would love to get you scheduled for an initial consultation with our specialists.<br/><br/>` +
        `Do you have a preference for morning or afternoon appointment slots?`,
      text: (_leadName, orgName, service) =>
        `Checking in regarding your request for ${service} at ${orgName}. We would love to get you scheduled for an initial consultation with our specialists.\n\n` +
        `Do you have a preference for morning or afternoon appointment slots?`,
    },
    day3Followup: {
      subject: (orgName) => `Your health & wellness at ${orgName}`,
      body: (_leadName, _orgName, service) =>
        `Just checking back. We understand that health decisions are important, and we're here to answer any questions you may have about <strong>${service}</strong>.<br/><br/>` +
        `Please let us know if you would like to proceed with scheduling your appointment.`,
      text: (_leadName, _orgName, service) =>
        `Just checking back. We understand that health decisions are important, and we're here to answer any questions you may have about ${service}.\n\n` +
        `Please let us know if you would like to proceed with scheduling your appointment.`,
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // GENERAL (fallback — matches the original pre-personalization behaviour)
  // ─────────────────────────────────────────────────────────────────────────
  General: {
    welcome: {
      subject: (orgName) => `Welcome to ${orgName}!`,
      body: (_leadName, orgName, service) =>
        `Thank you for reaching out to <strong>${orgName}</strong>!<br/><br/>` +
        `We have received your enquiry regarding <strong>${service}</strong>. Our team is reviewing your information and will be in touch with you shortly.`,
      text: (_leadName, orgName, service) =>
        `Thank you for reaching out to ${orgName}!\n\n` +
        `We have received your enquiry regarding ${service}. Our team is reviewing your information and will be in touch with you shortly.`,
    },
    day1Followup: {
      subject: (orgName) => `Following up regarding your enquiry with ${orgName}`,
      body: (_leadName, orgName, service) =>
        `I wanted to quickly check in regarding your enquiry about <strong>${service}</strong> at ${orgName}.<br/><br/>` +
        `Do you have any questions, or would you like to schedule a quick call to go over details? Let me know what works best for you.`,
      text: (_leadName, orgName, service) =>
        `I wanted to quickly check in regarding your enquiry about ${service} at ${orgName}.\n\n` +
        `Do you have any questions, or would you like to schedule a quick call to go over details? Let me know what works best for you.`,
    },
    day3Followup: {
      subject: (orgName, service) => `Checking back in: ${service}`,
      body: (_leadName, _orgName, service) =>
        `Just following up on my previous message. I know you're busy, but I wanted to make sure we answered any questions you might have about our <strong>${service}</strong> service.<br/><br/>` +
        `Please feel free to reply directly here if you are still looking to proceed or if you need any additional information.`,
      text: (_leadName, _orgName, service) =>
        `Just following up on my previous message. I know you're busy, but I wanted to make sure we answered any questions you might have about our ${service} service.\n\n` +
        `Please feel free to reply directly here if you are still looking to proceed or if you need any additional information.`,
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT WRAPPERS
// These own the structural envelope (greeting, sign-off, footer) for every email.
// Template body/text closures above must never duplicate this structure.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Wraps the HTML body fragment from a template inside the full branded email layout.
 * Injects the greeting, branded header, content card, sign-off, and footer.
 * This is the ONLY place the HTML greeting and sign-off are defined.
 */
export function wrapHtmlLayout(
  contentHtml: string,
  context: EmailTemplateContext
): string {
  const branding = context.organizationBranding || {};
  const primaryColor = branding.primaryColor || "#4F46E5";
  const fontFamily =
    branding.fontFamily ||
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const orgName = context.organizationName;

  return `
    <div style="background-color: #f9fafb; padding: 32px 16px; font-family: ${fontFamily}; min-height: 100%; box-sizing: border-box;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03); border: 1px solid #e5e7eb;">
        <!-- Top Accent Bar (Branding Primary Color) -->
        <div style="height: 6px; background-color: ${primaryColor};"></div>

        <!-- Header / Branding logo -->
        <div style="padding: 32px 32px 20px 32px; border-bottom: 1px solid #f3f4f6; text-align: center;">
          ${
            branding.logoUrl
              ? `<img src="${branding.logoUrl}" alt="${orgName}" style="max-height: 48px; display: inline-block;" />`
              : `<span style="font-size: 20px; font-weight: 700; color: #111827; letter-spacing: -0.025em;">${orgName}</span>`
          }
        </div>

        <!-- Content Body -->
        <div style="padding: 32px; color: #374151; font-size: 15px; line-height: 1.6;">
          <h2 style="color: #111111; font-size: 19px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Hello ${context.leadName},</h2>
          ${contentHtml}
          <hr style="border: none; border-top: 1px solid #eaeaea; margin: 24px 0;" />
          <p style="font-size: 15px; font-weight: 600; margin-top: 0; margin-bottom: 0;">Best regards,<br/>The ${orgName} Team</p>
        </div>

        <!-- Footer -->
        <div style="padding: 24px 32px; background-color: #f9fafb; border-top: 1px solid #f3f4f6; text-align: center; font-size: 12px; color: #888888; line-height: 1.5;">
          <p style="margin: 0 0 8px 0; font-weight: 600; color: #4b5563;">${orgName}</p>
          ${branding.footerText ? `<p style="margin: 0 0 12px 0;">${branding.footerText}</p>` : ""}
          <p style="margin: 0;">If you are no longer interested in receiving follow-up updates, you can reply directly to let us know.</p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Wraps the plain-text body fragment from a template inside the full plain-text email layout.
 * Injects the greeting, sign-off, and footer — mirroring what wrapHtmlLayout does for HTML.
 * This is the ONLY place the plain-text greeting and sign-off are defined.
 */
export function wrapTextLayout(
  contentText: string,
  context: EmailTemplateContext
): string {
  const branding = context.organizationBranding || {};
  const orgName = context.organizationName;

  const footerLines = [
    `Best regards,`,
    `The ${orgName} Team`,
    ``,
    `---`,
    orgName,
    ...(branding.footerText ? [branding.footerText] : []),
    `If you are no longer interested in receiving follow-up updates, you can reply directly to let us know.`,
  ];

  return `Hello ${context.leadName},\n\n${contentText}\n\n${footerLines.join("\n")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC GENERATOR FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates the Welcome Email for a given template context.
 * Reads subject, body, and text from the industryTemplates registry —
 * there is no hardcoded content here.
 */
export function generateWelcomeEmail(
  context: EmailTemplateContext
): EmailTemplateOutput {
  const industry = context.businessType || "General";
  const def = industryTemplates[industry] ?? industryTemplates.General;

  const subject = def.welcome.subject(
    context.organizationName,
    context.serviceInterested
  );
  const bodyFragment = def.welcome.body(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );
  const textFragment = def.welcome.text(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );

  return {
    subject,
    html: wrapHtmlLayout(bodyFragment, context),
    text: wrapTextLayout(textFragment, context),
  };
}

/**
 * Generates the Day 1 Follow-up Email for a given template context.
 * Reads subject, body, and text from the industryTemplates registry —
 * there is no hardcoded content here.
 */
export function generateDay1Followup(
  context: EmailTemplateContext
): EmailTemplateOutput {
  const industry = context.businessType || "General";
  const def = industryTemplates[industry] ?? industryTemplates.General;

  const subject = def.day1Followup.subject(
    context.organizationName,
    context.serviceInterested
  );
  const bodyFragment = def.day1Followup.body(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );
  const textFragment = def.day1Followup.text(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );

  return {
    subject,
    html: wrapHtmlLayout(bodyFragment, context),
    text: wrapTextLayout(textFragment, context),
  };
}

/**
 * Generates the Day 3 Follow-up Email for a given template context.
 * Reads subject, body, and text from the industryTemplates registry —
 * there is no hardcoded content here.
 */
export function generateDay3Followup(
  context: EmailTemplateContext
): EmailTemplateOutput {
  const industry = context.businessType || "General";
  const def = industryTemplates[industry] ?? industryTemplates.General;

  const subject = def.day3Followup.subject(
    context.organizationName,
    context.serviceInterested
  );
  const bodyFragment = def.day3Followup.body(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );
  const textFragment = def.day3Followup.text(
    context.leadName,
    context.organizationName,
    context.serviceInterested
  );

  return {
    subject,
    html: wrapHtmlLayout(bodyFragment, context),
    text: wrapTextLayout(textFragment, context),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTEXT RESOLVER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Resolves the EmailTemplateContext from a lead and its associated organization.
 *
 * Resolution order:
 *  1. Parse onboardingNotes as JSON → extract businessType + branding config.
 *  2. Fall back to keyword heuristics on org name + onboardingNotes text.
 *  3. Fall back to "General" with a default brand color.
 */
export function getTemplateContextForLead(
  lead: Lead & { organization: Organization }
): EmailTemplateContext {
  const org = lead.organization;
  let businessType: BusinessType = "General";
  let branding: OrganizationBranding = {};

  // 1. Attempt JSON parse of onboardingNotes for explicit configuration
  if (org.onboardingNotes) {
    try {
      const parsed = JSON.parse(org.onboardingNotes.trim());
      if (parsed && typeof parsed === "object") {
        if (parsed.businessType) {
          businessType = parsed.businessType as BusinessType;
        }
        if (parsed.branding) {
          branding = parsed.branding as OrganizationBranding;
        }
      }
    } catch {
      // Plain-text notes — proceed to heuristic detection below
    }
  }

  // 2. Keyword-based industry detection if still unresolved
  if (businessType === "General") {
    const haystack = `${org.name} ${org.onboardingNotes ?? ""}`.toLowerCase();

    if (
      haystack.includes("crossfit") ||
      haystack.includes("fitness club") ||
      (haystack.includes("gym") && !haystack.includes("studio"))
    ) {
      businessType = "Gym";
    } else if (
      haystack.includes("fitness studio") ||
      haystack.includes("studio") ||
      haystack.includes("yoga") ||
      haystack.includes("pilates")
    ) {
      businessType = "Fitness Studio";
    } else if (
      haystack.includes("salon") ||
      haystack.includes("spa") ||
      haystack.includes("hair") ||
      haystack.includes("beauty")
    ) {
      businessType = "Salon";
    } else if (
      haystack.includes("real estate") ||
      haystack.includes("realty") ||
      haystack.includes("properties") ||
      haystack.includes("property")
    ) {
      businessType = "Real Estate";
    } else if (
      haystack.includes("clinic") ||
      haystack.includes("dental") ||
      haystack.includes("medical") ||
      haystack.includes("health") ||
      haystack.includes("orthodontic")
    ) {
      businessType = "Clinic";
    }
  }

  // 3. Assign default primary color by industry if not already set via JSON config
  if (!branding.primaryColor) {
    switch (businessType) {
      case "Gym":
        branding.primaryColor = "#ef4444"; // Red
        break;
      case "Fitness Studio":
        branding.primaryColor = "#10b981"; // Emerald
        break;
      case "Salon":
        branding.primaryColor = "#ec4899"; // Pink
        break;
      case "Real Estate":
        branding.primaryColor = "#3b82f6"; // Blue
        break;
      case "Clinic":
        branding.primaryColor = "#06b6d4"; // Cyan
        break;
      default:
        branding.primaryColor = "#4f46e5"; // Indigo (General)
    }
  }

  return {
    leadName: lead.name,
    serviceInterested: lead.serviceInterested || "our services",
    organizationName: org.name,
    organizationBranding: branding,
    businessType,
  };
}

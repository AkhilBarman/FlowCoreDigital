export interface CustomFormField {
  id: string;
  label: string;
  type: "text" | "textarea" | "select" | "date";
  placeholder?: string;
  required?: boolean;
  options?: string[]; // for select dropdown
}

export interface FormConfig {
  title: string;
  subtitle: string;
  buttonText: string;
  services: string[];
  customFields: CustomFormField[];
  primaryColor?: string;
}

export function getDefaultFormConfig(businessType?: string | null): FormConfig {
  const type = businessType?.toLowerCase() || "general";
  if (type.includes("gym") || type.includes("fitness")) {
    return {
      title: "Claim Your Free 3-Day Trial Pass",
      subtitle: "Leave your contact info and our head trainer will schedule your initial fitness assessment.",
      buttonText: "Claim Free Pass",
      services: [
        "General Enquiry",
        "Membership",
        "Personal Training",
        "Free Trial Session",
        "Weight Loss / Conditioning",
        "Group Classes",
      ],
      customFields: [],
      primaryColor: "#0284c7",
    };
  }

  // General / Salon / Spa default
  return {
    title: "Book Your Styling & Beauty Session",
    subtitle: "Fill in your details and our salon concierge will confirm your appointment time.",
    buttonText: "Book Appointment",
    services: [
      "General Enquiry",
      "Haircut & Creative Styling",
      "Balayage & Hair Coloring",
      "Keratin Therapy & Hair Spa",
      "Bridal & Party Makeup",
      "HydraFacial & Skin Glow",
      "Manicure & Pedicure Spa",
    ],
    customFields: [
      {
        id: "notes",
        label: "Special Requests / Notes",
        type: "textarea",
        placeholder: "Tell us about your hair or skin goals, stylist preference, etc...",
        required: false,
      },
    ],
    primaryColor: "#f43f5e",
  };
}

export function parseFormConfig(raw: unknown, businessType?: string | null): FormConfig {
  const defaults = getDefaultFormConfig(businessType);
  if (!raw || typeof raw !== "object") {
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  return {
    title: typeof obj.title === "string" && obj.title.trim() ? obj.title.trim() : defaults.title,
    subtitle: typeof obj.subtitle === "string" ? obj.subtitle.trim() : defaults.subtitle,
    buttonText: typeof obj.buttonText === "string" && obj.buttonText.trim() ? obj.buttonText.trim() : defaults.buttonText,
    services:
      Array.isArray(obj.services) && obj.services.length > 0
        ? (obj.services.filter((s) => typeof s === "string" && s.trim().length > 0) as string[])
        : defaults.services,
    customFields: Array.isArray(obj.customFields)
      ? (obj.customFields.filter(
          (f) => f && typeof f === "object" && typeof (f as Record<string, unknown>).id === "string"
        ) as CustomFormField[])
      : defaults.customFields,
    primaryColor: typeof obj.primaryColor === "string" ? obj.primaryColor : defaults.primaryColor,
  };
}

export function generateSnippetCode(slug: string, config: FormConfig): string {
  const optionsObj: Record<string, unknown> = {
    organizationSlug: slug,
    title: config.title,
    subtitle: config.subtitle,
    buttonText: config.buttonText,
    services: config.services,
  };

  if (config.customFields && config.customFields.length > 0) {
    optionsObj.customFields = config.customFields;
  }
  if (config.primaryColor) {
    optionsObj.primaryColor = config.primaryColor;
  }

  const optionsJson = JSON.stringify(optionsObj, null, 2)
    .split("\n")
    .map((line, idx) => (idx === 0 ? line : "    " + line))
    .join("\n");

  return [
    '<!-- 1. Place this container where you want the enquiry form to appear -->',
    '<div id="flowcore-enquiry"></div>',
    '',
    '<!-- 2. Paste the FlowCore script before </body> -->',
    '<script src="https://flow-core-digital-9gbr.vercel.app/sdk.js"></script>',
    '<script>',
    'FlowCore.init(' + optionsJson + ');',
    '</script>',
  ].join("\n");
}

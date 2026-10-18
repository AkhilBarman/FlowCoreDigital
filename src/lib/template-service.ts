import {
  EmailTemplateContext,
  EmailTemplateOutput,
  wrapHtmlLayout,
  wrapTextLayout,
} from "@/config/emailTemplates";
import { sanitizeHtml } from "@/lib/security";

export interface TemplateVariables {
  leadName: string;
  organizationName: string;
  serviceInterested: string;
}

export interface ParsedEmailTemplate {
  subject: string;
  body: string;
}

export interface ParsedTemplateSet {
  welcome?: ParsedEmailTemplate;
  day1?: ParsedEmailTemplate;
  day3?: ParsedEmailTemplate;
}

/**
 * Interpolates dynamic variables like {{lead_name}}, {{service}}, and {{business_name}} into text or HTML.
 */
export function interpolateVariables(
  rawText: string,
  variables: TemplateVariables
): string {
  if (!rawText) return "";

  return rawText
    .replace(/\{\{\s*(lead_name|leadName|name)\s*\}\}/gi, variables.leadName)
    .replace(/\{\{\s*(service|service_interested|serviceInterested)\s*\}\}/gi, variables.serviceInterested)
    .replace(/\{\{\s*(business_name|businessName|org_name|organizationName)\s*\}\}/gi, variables.organizationName);
}

/**
 * Renders a full EmailTemplateOutput (subject, html, text) using a custom template and context.
 */
export function renderCustomTemplate(
  custom: { subject: string; body: string },
  context: EmailTemplateContext
): EmailTemplateOutput {
  const vars: TemplateVariables = {
    leadName: context.leadName,
    organizationName: context.organizationName,
    serviceInterested: context.serviceInterested,
  };

  const subject = interpolateVariables(custom.subject, vars);
  const rawBody = interpolateVariables(custom.body, vars);

  // If the rawBody is multi-line plain text with newlines, convert double newlines to paragraph breaks for HTML
  const formattedHtmlBody = rawBody.includes("<") && rawBody.includes(">")
    ? sanitizeHtml(rawBody)
    : rawBody
        .split(/\n\n+/)
        .map((p) => `<p style="margin-bottom: 14px;">${sanitizeHtml(p.trim()).replace(/\n/g, "<br/>")}</p>`)
        .join("");

  const formattedTextBody = rawBody.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<[^>]*>/g, "");

  return {
    subject,
    html: wrapHtmlLayout(formattedHtmlBody, context),
    text: wrapTextLayout(formattedTextBody, context),
  };
}

/**
 * Builds the engineered copywriting prompt to prefill into ChatGPT or Claude.
 */
export function buildAIPrompt(orgName: string, options?: { businessType?: string; statusLabels?: Record<string, string> }): string {
  const typeStr = options?.businessType ? `(${options.businessType})` : "";
  const wonTag = options?.statusLabels?.JOINED ? `"${options.statusLabels.JOINED}"` : '"Joined" or "Converted"';

  return `You are an expert sales conversion copywriter for ${orgName} ${typeStr}.

I need you to generate 3 high-converting email templates for our prospective leads:
1. Welcome Email (dispatched immediately upon lead inquiry)
2. Day 1 Follow-Up Email (dispatched 24 hours later if they haven't booked or converted to ${wonTag})
3. Day 3 Follow-Up Email (dispatched 3 days later as a warm, value-driven nudge)

Before generating the final templates, please ask me 3 quick questions about:
1. Our exact services or core offer
2. The tone (e.g. professional, friendly, energetic, direct)
3. The main Call to Action (e.g. reply to this email, book a consultation call, drop in)

CRITICAL WRITING RULES:
- Write like a real human founder or business manager: concise, warm, crisp, and direct.
- DO NOT use em-dashes (—), en-dashes (–), or mid-sentence hyphens (-). Use clean commas or separate sentences.
- Avoid robotic AI filler phrases like "delighted to be part of your journey", "whether your goal is", or "look no further".
- Keep every email under 100 words. High clarity, clear next step, zero fluff.

Once I answer, produce the 3 emails strictly inside these delimiters so our software can automatically import them:

---START_WELCOME---
SUBJECT: [Welcome Email Subject Line]
BODY:
[Welcome Email Body here. You can use {{lead_name}}, {{service}}, and {{business_name}} as dynamic placeholders]
---END_WELCOME---

---START_DAY1---
SUBJECT: [Day 1 Follow-Up Subject Line]
BODY:
[Day 1 Follow-Up Body here. You can use {{lead_name}}, {{service}}, and {{business_name}} as dynamic placeholders]
---END_DAY1---

---START_DAY3---
SUBJECT: [Day 3 Follow-Up Subject Line]
BODY:
[Day 3 Follow-Up Body here. You can use {{lead_name}}, {{service}}, and {{business_name}} as dynamic placeholders]
---END_DAY3---`;
}

/**
 * Robust parser that extracts WELCOME, DAY 1, and DAY 3 templates from the LLM's response.
 * Handles delimiters (---START_WELCOME---), markdown headings (### Welcome Email), or JSON blocks.
 */
export function parseAIGeneratedTemplates(
  rawText: string,
  preferredTab?: "WELCOME" | "FOLLOWUP_DAY_1" | "FOLLOWUP_DAY_3"
): ParsedTemplateSet {
  if (!rawText || typeof rawText !== "string") {
    return {};
  }

  const result: ParsedTemplateSet = {};

  // Strategy 1: Delimiter tags (---START_...--- to ---END_...---)
  const welcomeMatch = rawText.match(/---START_WELCOME---([\s\S]*?)---END_WELCOME---/i);
  if (welcomeMatch && welcomeMatch[1]) {
    result.welcome = parseSubjectAndBodyBlock(welcomeMatch[1]);
  }

  const day1Match = rawText.match(/---START_DAY1---([\s\S]*?)---END_DAY1---/i);
  if (day1Match && day1Match[1]) {
    result.day1 = parseSubjectAndBodyBlock(day1Match[1]);
  }

  const day3Match = rawText.match(/---START_DAY3---([\s\S]*?)---END_DAY3---/i);
  if (day3Match && day3Match[1]) {
    result.day3 = parseSubjectAndBodyBlock(day3Match[1]);
  }

  // Strategy 2: If delimiters weren't used, check for Markdown headers or numbered emails
  if (!result.welcome) {
    const mdWelcome = rawText.match(/(?:#+\s*Welcome\s*Email|1\.\s*Welcome\s*Email|Email\s*1\s*[:\-]|Welcome\s*Email\s*[:\-])([\s\S]*?)(?=(?:#+\s*(?:Day\s*1|Follow-?Up)|2\.\s*(?:Day\s*1|Follow-?Up)|Email\s*2\s*[:\-]|Follow-?up\s*1\s*[:\-]|$))/i);
    if (mdWelcome && mdWelcome[1]) {
      result.welcome = parseSubjectAndBodyBlock(mdWelcome[1]);
    }
  }

  if (!result.day1) {
    const mdDay1 = rawText.match(/(?:#+\s*(?:Day\s*1|Follow-?Up\s*1)|2\.\s*(?:Day\s*1|Follow-?Up\s*1)|Email\s*2\s*[:\-]|Follow-?up\s*(?:Email\s*)?1\s*[:\-])([\s\S]*?)(?=(?:#+\s*(?:Day\s*3|Follow-?Up\s*2)|3\.\s*(?:Day\s*3|Follow-?Up\s*2)|Email\s*3\s*[:\-]|Follow-?up\s*2\s*[:\-]|$))/i);
    if (mdDay1 && mdDay1[1]) {
      result.day1 = parseSubjectAndBodyBlock(mdDay1[1]);
    }
  }

  if (!result.day3) {
    const mdDay3 = rawText.match(/(?:#+\s*(?:Day\s*3|Follow-?Up\s*2)|3\.\s*(?:Day\s*3|Follow-?Up\s*2)|Email\s*3\s*[:\-]|Follow-?up\s*(?:Email\s*)?2\s*[:\-])([\s\S]*?)$/i);
    if (mdDay3 && mdDay3[1]) {
      result.day3 = parseSubjectAndBodyBlock(mdDay3[1]);
    }
  }

  // Strategy 3: Check for multiple SUBJECT: occurrences in the text
  if (!result.welcome && !result.day1 && !result.day3) {
    const subjectMatches = [...rawText.matchAll(/(?:^|\n)(?:SUBJECT|Subject):\s*([\s\S]+?)(?=(?:\r?\n(?:SUBJECT|Subject):)|$)/gi)];
    if (subjectMatches.length >= 2) {
      if (subjectMatches[0]) result.welcome = parseSubjectAndBodyBlock(subjectMatches[0][0]);
      if (subjectMatches[1]) result.day1 = parseSubjectAndBodyBlock(subjectMatches[1][0]);
      if (subjectMatches[2]) result.day3 = parseSubjectAndBodyBlock(subjectMatches[2][0]);
    }
  }

  // Strategy 4: If single email is pasted (as in SUBJECT: ... BODY: ...), populate active tab or welcome
  if (!result.welcome && !result.day1 && !result.day3) {
    const parsedSingle = parseSubjectAndBodyBlock(rawText);
    if (parsedSingle.body && parsedSingle.body.length > 5) {
      const lower = rawText.toLowerCase();
      if (preferredTab === "FOLLOWUP_DAY_1" || (!preferredTab && (lower.includes("day 1") || lower.includes("follow-up 1")))) {
        result.day1 = parsedSingle;
      } else if (preferredTab === "FOLLOWUP_DAY_3" || (!preferredTab && (lower.includes("day 3") || lower.includes("follow-up 2")))) {
        result.day3 = parsedSingle;
      } else {
        result.welcome = parsedSingle;
      }
    }
  }

  return result;
}

function parseSubjectAndBodyBlock(block: string): ParsedEmailTemplate {
  const cleanBlock = block.trim();
  let subject = "";
  let body = cleanBlock;

  // Check for "SUBJECT:" or "Subject:" prefix
  const subjectMatch = cleanBlock.match(/^[\s\S]*?(?:SUBJECT|Subject):\s*(.+?)(?:\r?\n|$)/i);
  if (subjectMatch && subjectMatch[1]) {
    subject = subjectMatch[1].trim().replace(/^["'*`]+|["'*`]+$/g, "");
    // Extract body after "BODY:" or after subject line
    const bodyMatch = cleanBlock.match(/(?:BODY|Body):\s*([\s\S]+)$/i);
    if (bodyMatch && bodyMatch[1]) {
      body = bodyMatch[1].trim();
    } else {
      const remaining = cleanBlock.substring(subjectMatch[0].length).trim();
      if (remaining) {
        body = remaining;
      }
    }
  }

  return {
    subject: subject || "Inquiry from FlowCore",
    body: body.trim(),
  };
}

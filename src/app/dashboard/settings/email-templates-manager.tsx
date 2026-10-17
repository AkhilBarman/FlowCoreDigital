"use client";

import { useState } from "react";
import {
  Mail,
  Sparkles,
  ExternalLink,
  Check,
  Save,
  Eye,
  Edit3,
  ClipboardPaste,
  Clock,
  Layers,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { parseAIGeneratedTemplates } from "@/lib/template-service";
import { cn } from "@/lib/utils";

interface TemplateRecord {
  subject: string;
  body: string;
  updatedAt?: string | Date;
}

interface EmailTemplatesManagerProps {
  initialTemplates: {
    WELCOME?: TemplateRecord;
    FOLLOWUP_DAY_1?: TemplateRecord;
    FOLLOWUP_DAY_3?: TemplateRecord;
  };
  organizationName: string;
  businessType?: string;
  aiPrompt: string;
}

type TabType = "WELCOME" | "FOLLOWUP_DAY_1" | "FOLLOWUP_DAY_3";

interface EmailStepMeta {
  id: TabType;
  stepNumber: number;
  title: string;
  timing: string;
  description: string;
  icon: typeof Clock;
}

const EMAIL_STEPS: EmailStepMeta[] = [
  {
    id: "WELCOME",
    stepNumber: 1,
    title: "Welcome Email",
    timing: "Immediate",
    description: "Dispatched automatically the instant a lead submits your enquiry form.",
    icon: Clock,
  },
  {
    id: "FOLLOWUP_DAY_1",
    stepNumber: 2,
    title: "Day 1 Follow-Up",
    timing: "24 Hours Later",
    description: "Dispatched 24 hours after enquiry if the lead status is still pending.",
    icon: Layers,
  },
  {
    id: "FOLLOWUP_DAY_3",
    stepNumber: 3,
    title: "Day 3 Follow-Up",
    timing: "3 Days Later",
    description: "Final automated follow-up sent 72 hours after enquiry.",
    icon: Layers,
  },
];

export function EmailTemplatesManager({
  initialTemplates,
  organizationName,
  aiPrompt,
}: EmailTemplatesManagerProps) {
  // Dropdown states: which emails are currently open/visible
  const [openEmails, setOpenEmails] = useState<Record<TabType, boolean>>({
    WELCOME: false,
    FOLLOWUP_DAY_1: false,
    FOLLOWUP_DAY_3: false,
  });

  // Preview toggle per email
  const [previewModes, setPreviewModes] = useState<Record<TabType, boolean>>({
    WELCOME: false,
    FOLLOWUP_DAY_1: false,
    FOLLOWUP_DAY_3: false,
  });

  const [showImportBox, setShowImportBox] = useState(false);
  const [aiRawInput, setAiRawInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [templates, setTemplates] = useState({
    WELCOME: {
      subject: initialTemplates.WELCOME?.subject || `Welcome to ${organizationName}!`,
      body:
        initialTemplates.WELCOME?.body ||
        `Thank you for reaching out to {{business_name}}!\n\nWe received your inquiry regarding our {{service}} programs and would love to get you started.\n\nReply directly to this email to book your introductory session.`,
    },
    FOLLOWUP_DAY_1: {
      subject:
        initialTemplates.FOLLOWUP_DAY_1?.subject ||
        `Checking in from ${organizationName}`,
      body:
        initialTemplates.FOLLOWUP_DAY_1?.body ||
        `Hi {{lead_name}},\n\nI wanted to quickly check in! Are you still looking to get started with {{service}} at {{business_name}}?\n\nLet me know if you have any questions or when you might be free to chat.`,
    },
    FOLLOWUP_DAY_3: {
      subject:
        initialTemplates.FOLLOWUP_DAY_3?.subject ||
        `Your special invitation to ${organizationName}`,
      body:
        initialTemplates.FOLLOWUP_DAY_3?.body ||
        `Hi {{lead_name}},\n\nI know life gets busy, but I wanted to make sure you didn't miss out on exploring {{service}} at {{business_name}}.\n\nReply to this email if you'd like to reserve your spot!`,
    },
  });

  const toggleEmail = (id: TabType) => {
    setOpenEmails((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllEmails = (open: boolean) => {
    setOpenEmails({
      WELCOME: open,
      FOLLOWUP_DAY_1: open,
      FOLLOWUP_DAY_3: open,
    });
  };

  const handleOpenChatGPT = () => {
    const chatGptUrl = `https://chatgpt.com/?q=${encodeURIComponent(aiPrompt)}`;
    window.open(chatGptUrl, "_blank", "noopener,noreferrer");
  };

  const handleOpenClaude = () => {
    const claudeUrl = `https://claude.ai/new?q=${encodeURIComponent(aiPrompt)}`;
    window.open(claudeUrl, "_blank", "noopener,noreferrer");
  };

  const handleParseAIResponse = () => {
    if (!aiRawInput.trim()) {
      toast.error("Please paste the AI's response first.");
      return;
    }

    const parsed = parseAIGeneratedTemplates(aiRawInput, "WELCOME");
    const hasWelcome = Boolean(parsed.welcome?.subject && parsed.welcome?.body);
    const hasDay1 = Boolean(parsed.day1?.subject && parsed.day1?.body);
    const hasDay3 = Boolean(parsed.day3?.subject && parsed.day3?.body);
    const count = (hasWelcome ? 1 : 0) + (hasDay1 ? 1 : 0) + (hasDay3 ? 1 : 0);

    if (count > 0) {
      setTemplates((prev) => {
        const next = { ...prev };
        if (hasWelcome) {
          next.WELCOME = { subject: parsed.welcome!.subject, body: parsed.welcome!.body };
        }
        if (hasDay1) {
          next.FOLLOWUP_DAY_1 = { subject: parsed.day1!.subject, body: parsed.day1!.body };
        }
        if (hasDay3) {
          next.FOLLOWUP_DAY_3 = { subject: parsed.day3!.subject, body: parsed.day3!.body };
        }
        return next;
      });

      // Automatically open the imported emails so the user can inspect them
      setOpenEmails({
        WELCOME: hasWelcome,
        FOLLOWUP_DAY_1: hasDay1,
        FOLLOWUP_DAY_3: hasDay3,
      });

      toast.success(`Successfully imported ${count} template${count > 1 ? "s" : ""} from AI! Review and click Save.`);
      setShowImportBox(false);
      setAiRawInput("");
    } else {
      toast.warning("Could not auto-detect template blocks. Please ensure the response includes the delimited sections.");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/organization/settings/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templates }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to save templates");
      }

      setSavedSuccess(true);
      toast.success("All 3 email templates saved! Outgoing emails will now use your latest copy.");
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error saving templates");
    } finally {
      setSaving(false);
    }
  };

  // Helper for live preview interpolation
  const getInterpolatedPreview = (id: TabType) => {
    const current = templates[id];
    const previewSubject = current.subject
      .replace(/\{\{\s*(lead_name|leadName|name)\s*\}\}/gi, "Sarah Connor")
      .replace(/\{\{\s*(business_name|businessName|org_name|organizationName)\s*\}\}/gi, organizationName)
      .replace(/\{\{\s*(service|service_interested|serviceInterested)\s*\}\}/gi, "Signature Session");

    const previewBody = current.body
      .replace(/\{\{\s*(lead_name|leadName|name)\s*\}\}/gi, "Sarah Connor")
      .replace(/\{\{\s*(business_name|businessName|org_name|organizationName)\s*\}\}/gi, organizationName)
      .replace(/\{\{\s*(service|service_interested|serviceInterested)\s*\}\}/gi, "Signature Session");

    return { previewSubject, previewBody };
  };

  const anyOpen = openEmails.WELCOME || openEmails.FOLLOWUP_DAY_1 || openEmails.FOLLOWUP_DAY_3;

  return (
    <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 w-full">
      <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
        <Mail className="size-5" />
      </div>

      <div className="min-w-0 flex-1 space-y-6 w-full">
        {/* Header with Title and Global Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Email Templates &amp; AI Copywriter
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Sparkles className="size-3" /> AI Powered
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Customize the Welcome email and 2 automated follow-up emails sent to your leads.
              Click any email below to view or edit its contents.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowImportBox(!showImportBox)}
              className="h-8 gap-1.5 text-xs cursor-pointer shadow-sm"
            >
              <ClipboardPaste className="size-3.5 text-primary" />
              {showImportBox ? "Hide Paste Box" : "Paste AI Response"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAllEmails(!anyOpen)}
              className="h-8 text-xs cursor-pointer text-muted-foreground hover:text-foreground"
            >
              {anyOpen ? "Collapse All" : "Expand All"}
            </Button>
          </div>
        </div>

        {/* AI Launch Bar */}
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Generate High-Converting Copy With AI
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Click below to pre-populate the prompt in your favorite LLM
            </span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            FlowCore automatically tailors the prompt with your business name (<strong>{organizationName}</strong>).
            The AI will ask you 3 quick diagnostic questions before crafting your 3 templates.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1 w-full">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleOpenChatGPT}
              className="w-full sm:w-auto h-8 gap-1.5 text-xs cursor-pointer shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <ExternalLink className="size-3.5" />
              Open in ChatGPT
            </Button>

            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleOpenClaude}
              className="w-full sm:w-auto h-8 gap-1.5 text-xs cursor-pointer shadow-sm bg-orange-600 hover:bg-orange-700 text-white"
            >
              <ExternalLink className="size-3.5" />
              Open in Claude
            </Button>
          </div>
        </div>

        {/* Smart Paste / Import Box */}
        {showImportBox && (
          <div className="rounded-xl border border-border/70 bg-card p-4 space-y-3 animate-in fade-in duration-200 shadow-sm">
            <div className="flex items-center justify-between">
              <Label htmlFor="ai-raw-input" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ClipboardPaste className="size-3.5 text-primary" /> Paste Raw Response from Claude or ChatGPT
              </Label>
              <span className="text-[11px] text-muted-foreground">
                Automatically extracts Subject &amp; Body for all 3 emails
              </span>
            </div>
            <Textarea
              id="ai-raw-input"
              value={aiRawInput}
              onChange={(e) => setAiRawInput(e.target.value)}
              placeholder="Paste the entire response from Claude or ChatGPT here..."
              rows={6}
              className="font-mono text-xs"
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowImportBox(false)}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleParseAIResponse}
                className="h-8 gap-1.5 text-xs font-medium cursor-pointer shadow-sm"
              >
                <Sparkles className="size-3.5" /> Parse &amp; Apply Templates
              </Button>
            </div>
          </div>
        )}

        {/* Collapsible Email Dropdowns Accordion */}
        <div className="space-y-3">
          {EMAIL_STEPS.map((step) => {
            const isOpen = Boolean(openEmails[step.id]);
            const isPreview = Boolean(previewModes[step.id]);
            const { previewSubject, previewBody } = getInterpolatedPreview(step.id);

            return (
              <div
                key={step.id}
                className={cn(
                  "rounded-xl border transition-all duration-200 overflow-hidden",
                  isOpen
                    ? "border-primary/40 bg-card shadow-sm ring-1 ring-primary/20"
                    : "border-border/60 bg-muted/15 hover:bg-muted/30 hover:border-border"
                )}
              >
                {/* Header Toggle / Click to Open or Close */}
                <button
                  type="button"
                  onClick={() => toggleEmail(step.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "rounded-lg p-2 shrink-0 transition-colors",
                        isOpen ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                      )}
                    >
                      <step.icon className="size-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {step.stepNumber}. {step.title}
                        </span>
                        <span className="rounded-full bg-muted/80 border border-border/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {step.timing}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5 max-w-xl">
                        <span className="font-medium text-foreground/80">Subject:</span>{" "}
                        {templates[step.id].subject || "(No subject set)"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className="text-xs font-medium text-primary hidden sm:inline">
                      {isOpen ? "Close" : "View & Edit"}
                    </span>
                    <div
                      className={cn(
                        "size-7 rounded-full flex items-center justify-center border border-border/60 bg-background text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180 text-primary border-primary/40"
                      )}
                    >
                      <ChevronDown className="size-4" />
                    </div>
                  </div>
                </button>

                {/* Dropdown Content (Expands when clicked) */}
                {isOpen && (
                  <div className="px-3.5 pb-4 pt-1 sm:px-5 sm:pb-5 border-t border-border/50 space-y-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Inner header controls */}
                    <div className="flex items-center justify-between pt-2">
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant={!isPreview ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPreviewModes((prev) => ({ ...prev, [step.id]: false }))}
                          className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
                        >
                          <Edit3 className="size-3" /> Edit
                        </Button>
                        <Button
                          type="button"
                          variant={isPreview ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPreviewModes((prev) => ({ ...prev, [step.id]: true }))}
                          className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
                        >
                          <Eye className="size-3" /> Preview
                        </Button>
                      </div>
                    </div>

                    {!isPreview ? (
                      /* Edit Mode */
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`subject-${step.id}`}
                            className="text-xs font-semibold text-foreground"
                          >
                            Email Subject Line
                          </Label>
                          <Input
                            id={`subject-${step.id}`}
                            value={templates[step.id].subject}
                            onChange={(e) =>
                              setTemplates((prev) => ({
                                ...prev,
                                [step.id]: { ...prev[step.id], subject: e.target.value },
                              }))
                            }
                            placeholder={`e.g. Welcome to ${organizationName}!`}
                            className="text-sm font-medium"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`body-${step.id}`}
                            className="text-xs font-semibold text-foreground"
                          >
                            Email Body Content
                          </Label>
                          <Textarea
                            id={`body-${step.id}`}
                            value={templates[step.id].body}
                            onChange={(e) =>
                              setTemplates((prev) => ({
                                ...prev,
                                [step.id]: { ...prev[step.id], body: e.target.value },
                              }))
                            }
                            rows={7}
                            placeholder="Write your email body here..."
                            className="text-sm leading-relaxed"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                            <span>
                              FlowCore automatically wraps this inside your brand layout, greeting, and signature.
                            </span>
                            <div className="flex items-center gap-1.5 font-mono text-[10px]">
                              <span>Tags:</span>
                              <span className="rounded bg-muted px-1 py-0.5 text-foreground">
                                {"{{lead_name}}"}
                              </span>
                              <span className="rounded bg-muted px-1 py-0.5 text-foreground">
                                {"{{business_name}}"}
                              </span>
                              <span className="rounded bg-muted px-1 py-0.5 text-foreground">
                                {"{{service}}"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleEmail(step.id)}
                            className="h-7 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Close Email
                          </Button>
                        </div>
                      </div>
                    ) : (
                      /* Live Preview Mode */
                      <div className="rounded-xl border border-border/60 bg-muted/10 p-4 sm:p-5 space-y-4">
                        <div className="border-b border-border/50 pb-2.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Live Preview for {step.title} (Recipient: Sarah Connor)
                          </span>
                          <p className="text-sm font-bold text-foreground mt-1">
                            Subject: <span className="font-semibold text-primary">{previewSubject}</span>
                          </p>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-card p-5 shadow-xs max-w-lg mx-auto space-y-3.5">
                          <div className="border-b border-border/40 pb-2.5 text-center">
                            <span className="text-base font-extrabold text-primary tracking-tight">
                              {organizationName}
                            </span>
                          </div>
                          <div className="text-sm text-foreground/90 space-y-2.5 leading-relaxed whitespace-pre-wrap">
                            <p className="font-semibold">Hello Sarah Connor,</p>
                            <p>{previewBody}</p>
                            <div className="pt-2 text-center">
                              <span className="inline-block rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm">
                                Reply to {organizationName}
                              </span>
                            </div>
                            <hr className="border-border/40 my-2.5" />
                            <p className="text-xs text-muted-foreground">
                              Best regards,<br />
                              <span className="font-semibold text-foreground">The {organizationName} Team</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleEmail(step.id)}
                            className="h-7 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Close Preview
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Global Save Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-border/50">
          <span className="text-[11px] text-muted-foreground">
            Changes apply instantly to all subsequent automated emails.
          </span>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto h-9 gap-1.5 cursor-pointer shadow-sm text-xs font-semibold"
          >
            {savedSuccess ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                <span>Templates Saved</span>
              </>
            ) : (
              <>
                <Save className="size-3.5" />
                <span>{saving ? "Saving All Templates..." : "Save Templates"}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  Mail,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Save,
  Eye,
  FileCode,
  ArrowRight,
  ClipboardPaste,
  HelpCircle,
  Clock,
  Layers,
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

export function EmailTemplatesManager({
  initialTemplates,
  organizationName,
  businessType = "General",
  aiPrompt,
}: EmailTemplatesManagerProps) {
  const [activeTab, setActiveTab] = useState<TabType>("WELCOME");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showImportBox, setShowImportBox] = useState(false);
  const [aiRawInput, setAiRawInput] = useState("");
  const [showPreview, setShowPreview] = useState(false);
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

  const handleCopyPrompt = () => {
    void navigator.clipboard.writeText(aiPrompt);
    setCopiedPrompt(true);
    toast.success("AI copywriting prompt copied to clipboard!");
    setTimeout(() => setCopiedPrompt(false), 2000);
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

    const parsed = parseAIGeneratedTemplates(aiRawInput);
    let count = 0;

    setTemplates((prev) => {
      const next = { ...prev };
      if (parsed.welcome && parsed.welcome.subject && parsed.welcome.body) {
        next.WELCOME = { subject: parsed.welcome.subject, body: parsed.welcome.body };
        count++;
      }
      if (parsed.day1 && parsed.day1.subject && parsed.day1.body) {
        next.FOLLOWUP_DAY_1 = { subject: parsed.day1.subject, body: parsed.day1.body };
        count++;
      }
      if (parsed.day3 && parsed.day3.subject && parsed.day3.body) {
        next.FOLLOWUP_DAY_3 = { subject: parsed.day3.subject, body: parsed.day3.body };
        count++;
      }
      return next;
    });

    if (count > 0) {
      toast.success(`Successfully imported ${count} template${count > 1 ? "s" : ""} from AI! Review and click Save.`);
      setShowImportBox(false);
      setAiRawInput("");
    } else {
      toast.warning("Could not auto-detect template blocks. Please ensure the response includes the delimited sections.");
    }
  };

  const handleInsertVariable = (variable: string) => {
    setTemplates((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        body: prev[activeTab].body + ` ${variable}`,
      },
    }));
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

  // Preview generator
  const currentTemplate = templates[activeTab];
  const previewSubject = currentTemplate.subject
    .replace(/\{\{\s*(lead_name|leadName|name)\s*\}\}/gi, "Sarah Connor")
    .replace(/\{\{\s*(business_name|businessName|org_name|organizationName)\s*\}\}/gi, organizationName)
    .replace(/\{\{\s*(service|service_interested|serviceInterested)\s*\}\}/gi, "VIP Consultation");

  const previewBody = currentTemplate.body
    .replace(/\{\{\s*(lead_name|leadName|name)\s*\}\}/gi, "Sarah Connor")
    .replace(/\{\{\s*(business_name|businessName|org_name|organizationName)\s*\}\}/gi, organizationName)
    .replace(/\{\{\s*(service|service_interested|serviceInterested)\s*\}\}/gi, "VIP Consultation");

  return (
    <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 w-full">
      <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
        <Mail className="size-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-6 w-full">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Email Templates & AI Copywriter
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Sparkles className="size-3" /> AI Powered
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Customize the Welcome email and 2 automated follow-up emails sent to your leads.
              Use Claude or ChatGPT to generate compelling industry copy in seconds.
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
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="h-8 gap-1.5 text-xs cursor-pointer shadow-sm"
            >
              <Eye className="size-3.5" />
              {showPreview ? "Edit Mode" : "Live Preview"}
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

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleOpenChatGPT}
              className="h-8 gap-1.5 text-xs cursor-pointer shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <ExternalLink className="size-3.5" />
              Open in ChatGPT
            </Button>

            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleOpenClaude}
              className="h-8 gap-1.5 text-xs cursor-pointer shadow-sm bg-orange-600 hover:bg-orange-700 text-white"
            >
              <ExternalLink className="size-3.5" />
              Open in Claude
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyPrompt}
              className="h-8 gap-1.5 text-xs cursor-pointer shadow-sm"
            >
              {copiedPrompt ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>Copy AI Prompt</span>
                </>
              )}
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

        {/* Tab Navigation */}
        <div className="flex border-b border-border/60 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("WELCOME")}
            className={cn(
              "px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer",
              activeTab === "WELCOME"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="size-3.5" /> 1. Welcome Email (Immediate)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("FOLLOWUP_DAY_1")}
            className={cn(
              "px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer",
              activeTab === "FOLLOWUP_DAY_1"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="size-3.5" /> 2. Day 1 Follow-Up (24 hrs)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("FOLLOWUP_DAY_3")}
            className={cn(
              "px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px flex items-center gap-1.5 transition-colors cursor-pointer",
              activeTab === "FOLLOWUP_DAY_3"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="size-3.5" /> 3. Day 3 Follow-Up (3 days)
          </button>
        </div>

        {/* Dynamic Variable Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">Insert variables:</span>
          {[
            { tag: "{{lead_name}}", label: "Lead Name" },
            { tag: "{{service}}", label: "Service / Program" },
            { tag: "{{business_name}}", label: "Business Name" },
          ].map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => handleInsertVariable(item.tag)}
              className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/30 px-2 py-0.5 text-[11px] font-mono text-foreground hover:bg-muted/70 hover:border-primary/50 transition-colors cursor-pointer"
              title={`Click to append ${item.tag}`}
            >
              <span>{item.tag}</span>
              <span className="text-[10px] text-muted-foreground">({item.label})</span>
            </button>
          ))}
        </div>

        {/* Editor or Preview */}
        {!showPreview ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`subject-${activeTab}`} className="text-xs font-semibold text-foreground">
                Email Subject Line
              </Label>
              <Input
                id={`subject-${activeTab}`}
                value={templates[activeTab].subject}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    [activeTab]: { ...prev[activeTab], subject: e.target.value },
                  }))
                }
                placeholder="e.g. Welcome to {{business_name}}!"
                className="text-sm font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`body-${activeTab}`} className="text-xs font-semibold text-foreground">
                Email Body Content
              </Label>
              <Textarea
                id={`body-${activeTab}`}
                value={templates[activeTab].body}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    [activeTab]: { ...prev[activeTab], body: e.target.value },
                  }))
                }
                rows={9}
                placeholder="Write your email body here..."
                className="text-sm leading-relaxed"
              />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                FlowCore automatically wraps this body inside your brand header, greeting, signature, and unsubscribe footer.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border/60 bg-muted/10 p-5 space-y-4">
            <div className="border-b border-border/50 pb-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Live Preview (Sample Lead: Sarah Connor)
              </span>
              <p className="text-sm font-bold text-foreground mt-1">
                Subject: <span className="font-semibold text-primary">{previewSubject}</span>
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-card p-6 shadow-sm max-w-xl mx-auto space-y-4">
              <div className="border-b border-border/40 pb-3 text-center">
                <span className="text-base font-extrabold text-primary tracking-tight">
                  {organizationName}
                </span>
              </div>
              <div className="text-sm text-foreground/90 space-y-3 leading-relaxed whitespace-pre-wrap">
                <p className="font-semibold">Hello Sarah Connor,</p>
                <p>{previewBody}</p>
                <div className="pt-2 text-center">
                  <span className="inline-block rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm">
                    Reply to {organizationName}
                  </span>
                </div>
                <hr className="border-border/40 my-3" />
                <p className="text-xs text-muted-foreground">
                  Best regards,<br />
                  <span className="font-semibold text-foreground">The {organizationName} Team</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <span className="text-[11px] text-muted-foreground">
            Changes apply instantly to all subsequent automated emails.
          </span>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-9 gap-1.5 cursor-pointer shadow-sm text-xs font-semibold"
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

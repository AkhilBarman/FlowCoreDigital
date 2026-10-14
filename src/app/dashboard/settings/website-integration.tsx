"use client";

import { useState } from "react";
import { Copy, Check, Code, ShieldAlert, Sparkles, LayoutTemplate, Layers, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WebsiteIntegration({ slug }: { slug: string | null }) {
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [mode, setMode] = useState<"auto-render" | "capture-existing">("auto-render");

  if (!slug) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.05] p-4 text-sm text-destructive">
        <ShieldAlert className="size-5 shrink-0 text-destructive" />
        <p className="font-medium">No organization found.</p>
      </div>
    );
  }

  const autoRenderCode = `<!-- 1. Place this container where you want the enquiry form to appear -->\n<div id="flowcore-enquiry"></div>\n\n<!-- 2. Paste the FlowCore script before </body> -->\n<script src="https://flow-core-digital-9gbr.vercel.app/sdk.js"></script>\n<script>\nFlowCore.init({\n    organizationSlug: "${slug}"\n});\n</script>`;

  const captureExistingCode = `<!-- 1. Add data-flowcore to your existing HTML form -->\n<form data-flowcore action="/submit" method="POST">\n  <input type="text" name="name" placeholder="Full Name" required />\n  <input type="email" name="email" placeholder="Email" />\n  <input type="tel" name="phone" placeholder="Phone" />\n  <input type="text" name="service" placeholder="Goal / Service" />\n  <button type="submit">Send Enquiry</button>\n</form>\n\n<!-- 2. Paste the FlowCore script before </body> -->\n<script src="https://flow-core-digital-9gbr.vercel.app/sdk.js"></script>\n<script>\nFlowCore.init({\n    organizationSlug: "${slug}"\n});\n</script>`;

  const activeCode = mode === "auto-render" ? autoRenderCode : captureExistingCode;

  const handleCopySlug = () => {
    void navigator.clipboard.writeText(slug);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  const handleCopyCode = () => {
    void navigator.clipboard.writeText(activeCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-4 w-full">
      <div className="shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
        <Code className="size-5" />
      </div>
      <div className="min-w-0 w-full flex-1 space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Website Integration
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-400 border border-sky-500/20">
              <Sparkles className="size-3" /> Auto-Render Form v1.1
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Embed FlowCore on your gym or fitness website. Automatically renders a responsive enquiry
            form styled with your website&apos;s own CSS and fonts, complete with our signature badge.
          </p>
        </div>

        {/* Feature Highlights */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-500" /> Auto-Render
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Injects a full enquiry form with zero coding.
            </p>
          </div>
          <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-500" /> Native Styling
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Naturally adopts your website&apos;s fonts, colors, and layout.
            </p>
          </div>
          <div className="rounded-xl border border-border/50 bg-muted/20 p-3.5 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-500" /> Instant Pipeline
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Leads appear in your CRM and trigger automated emails.
            </p>
          </div>
        </div>

        {/* Organization Slug */}
        <div className="space-y-2">
          <label
            htmlFor="org-slug-field"
            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Your organization slug
          </label>
          <div className="flex w-full max-w-md flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <div className="relative flex w-full flex-1 items-center truncate rounded-lg border border-border/60 bg-muted/20 px-3 py-2 font-mono text-sm text-foreground">
              <span id="org-slug-field" className="truncate select-all">
                {slug}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopySlug}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 shadow-sm sm:w-auto sm:min-w-[90px]"
              aria-label="Copy organization slug"
            >
              {copiedSlug ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Copied
                  </span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span className="text-xs font-medium">Copy</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Integration Mode Switcher */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={mode === "auto-render" ? "default" : "outline"}
                size="sm"
                onClick={() => setMode("auto-render")}
                className="gap-1.5 text-xs cursor-pointer"
              >
                <LayoutTemplate className="size-3.5" />
                Auto-Render Form (Recommended)
              </Button>
              <Button
                type="button"
                variant={mode === "capture-existing" ? "default" : "outline"}
                size="sm"
                onClick={() => setMode("capture-existing")}
                className="gap-1.5 text-xs cursor-pointer"
              >
                <Layers className="size-3.5" />
                Capture Existing Form
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className="h-8 gap-1.5 cursor-pointer shadow-sm ml-auto"
              aria-label="Copy integration snippet"
            >
              {copiedCode ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Copied
                  </span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span className="text-xs font-medium">Copy snippet</span>
                </>
              )}
            </Button>
          </div>

          {/* Code display block */}
          <div className="relative w-full max-w-full overflow-hidden rounded-xl border border-border/60 bg-zinc-950">
            <pre className="max-w-full overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-zinc-300 sm:text-xs">
              <code className="select-all whitespace-pre">{activeCode}</code>
            </pre>
          </div>
        </div>

        {/* Live Form Preview */}
        <div className="space-y-3 rounded-xl border border-border/50 bg-background/50 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-sky-500" /> Form Live Preview
            </span>
            <span className="text-[11px] text-muted-foreground">Adopts your website&apos;s styling &amp; fonts</span>
          </div>

          <div className="mx-auto max-w-lg rounded-2xl border border-border/60 bg-card p-5 sm:p-6 shadow-sm space-y-4 text-left">
            <div>
              <h4 className="text-base font-bold text-foreground">Get in Touch</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Fill in your details and our team will get back to you shortly.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Your Full Name *
                </label>
                <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
                  John Doe
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Phone Number
                  </label>
                  <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
                    +1 (555) 000-0000
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Email Address
                  </label>
                  <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
                    john@example.com
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Service / Goal
                </label>
                <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
                  Membership Enquiry
                </div>
              </div>

              <button
                type="button"
                className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-sky-500 cursor-default"
              >
                Send Enquiry
              </button>

              {/* Bottom logo badge */}
              <div className="flex items-center justify-center gap-1.5 pt-3 border-t border-border/40 text-[11px] text-muted-foreground">
                <svg className="size-3.5" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Powered by <strong className="text-foreground">FlowCore</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Installation Steps */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            How to Install
          </p>
          <ol className="space-y-2.5">
            {[
              "Copy the integration snippet above.",
              "Place <div id=\"flowcore-enquiry\"></div> wherever you want the form on your website.",
              "Paste the <script> tags before the closing </body> tag of your website.",
              "Submit a test enquiry — your new lead will appear instantly on your Leads dashboard and trigger welcome automations!",
            ].map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-lg border border-border/40 bg-background/50 px-3 py-2.5 text-sm text-muted-foreground"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

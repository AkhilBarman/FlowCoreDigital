"use client";

import { useState } from "react";
import { Copy, Check, Code, Globe, ShieldAlert, ClipboardCopy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WebsiteIntegration({ slug }: { slug: string | null }) {
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!slug) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.05] p-4 text-sm text-destructive">
        <ShieldAlert className="size-5 shrink-0 text-destructive" />
        <p className="font-medium">No organization found.</p>
      </div>
    );
  }

  const integrationCode = `<script src="https://flow-core-digital-9gbr.vercel.app/sdk.js"></script>\n\n<script>\nFlowCore.init({\n    organizationSlug: "${slug}"\n});\n</script>`;

  const handleCopySlug = () => {
    void navigator.clipboard.writeText(slug);
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  const handleCopyCode = () => {
    void navigator.clipboard.writeText(integrationCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-4">
      <div className="shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
        <Code className="size-5" />
      </div>
      <div className="min-w-0 w-full flex-1 space-y-6">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Website Integration
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Add the FlowCore script to your website so enquiry forms automatically sync leads to your
            dashboard — no manual entry required.
          </p>
        </div>

        {/* What it does */}
        <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            What this does
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>• Captures form submissions from your website in real time</li>
            <li>• Creates leads in your FlowCore workspace instantly</li>
            <li>• Triggers welcome emails and follow-up automation automatically</li>
          </ul>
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

        {/* Integration snippet */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Integration snippet
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className="h-8 gap-1.5"
              aria-label="Copy integration snippet"
            >
              {copiedCode ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="size-3.5" />
                  Copy snippet
                </>
              )}
            </Button>
          </div>

          <div className="relative w-full max-w-full overflow-hidden rounded-xl border border-border/60 bg-zinc-950">
            <pre className="max-w-full overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-zinc-300 sm:text-xs">
              <code className="select-all whitespace-pre">
                <span className="text-zinc-500">&lt;</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-300"> </span>
                <span className="text-teal-400">src</span>
                <span className="text-zinc-500">=</span>
                <span className="text-emerald-400">
                  &quot;https://flow-core-digital-9gbr.vercel.app/sdk.js&quot;
                </span>
                <span className="text-zinc-500">&gt;&lt;/</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
                {"\n\n"}
                <span className="text-zinc-500">&lt;</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
                {"\n"}
                <span className="text-purple-400">FlowCore</span>
                <span className="text-zinc-400">.</span>
                <span className="text-blue-400">init</span>
                <span className="text-zinc-400">({"{"}</span>
                {"\n"}
                <span className="text-zinc-300">    </span>
                <span className="text-teal-400">organizationSlug</span>
                <span className="text-zinc-400">: </span>
                <span className="text-emerald-400">&quot;{slug}&quot;</span>
                {"\n"}
                <span className="text-zinc-400">{"});"}</span>
                {"\n"}
                <span className="text-zinc-500">&lt;/</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
              </code>
            </pre>
          </div>
        </div>

        {/* Installation steps */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Installation
          </p>
          <ol className="space-y-2.5">
            {[
              "Copy the integration snippet above.",
              "Paste it before the closing </body> tag on your website.",
              "Submit a test enquiry to confirm leads appear in your dashboard.",
            ].map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-lg border border-border/40 bg-background/50 px-3 py-2.5 text-sm text-muted-foreground"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <Button
          type="button"
          onClick={handleCopyCode}
          className="flex w-full cursor-pointer items-center justify-center gap-2 shadow-md shadow-primary/10 sm:w-auto"
          aria-label="Copy complete integration snippet"
        >
          {copiedCode ? (
            <>
              <Check className="size-4" />
              Snippet copied!
            </>
          ) : (
            <>
              <Globe className="size-4" />
              Copy integration code
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

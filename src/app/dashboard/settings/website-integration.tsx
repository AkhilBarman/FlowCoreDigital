"use client";

import { useState } from "react";
import { Copy, Check, Code, Globe, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WebsiteIntegration({ slug }: { slug: string | null }) {
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!slug) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/[0.05] p-4 flex gap-3 text-sm text-destructive items-center">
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
    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
      <div className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15 shrink-0">
        <Code className="size-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-6 w-full">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Website Integration</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Embed the FlowCore lead capture script on your website to automatically sync enquiries with your dashboard.
          </p>
        </div>

        {/* Read-only Organization Slug Field */}
        <div className="space-y-2">
          <label htmlFor="org-slug-field" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
            Organization Slug
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md w-full">
            <div className="relative flex-1 flex items-center rounded-lg border border-border/60 bg-muted/20 px-3 py-1.5 font-mono text-sm text-foreground select-all truncate w-full">
              <span id="org-slug-field" className="truncate">{slug}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopySlug}
              className="flex items-center gap-1.5 cursor-pointer shadow-sm w-full sm:w-auto sm:min-w-[85px] justify-center transition-all active:translate-y-px"
              aria-label="Copy Organization Slug"
            >
              {copiedSlug ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Copied</span>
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

        {/* Integration Code Snippet & Highlights */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Integration Code Snippet
            </span>
          </div>

          <div className="relative group/code w-full">
            <pre className="rounded-xl border border-border/60 bg-zinc-950 p-4 font-mono text-[11px] sm:text-xs text-zinc-300 overflow-x-auto leading-relaxed shadow-inner max-w-full">
              <code className="select-all">
                {/* Script Loader tag */}
                <span className="text-zinc-500">&lt;</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-300"> </span>
                <span className="text-teal-400">src</span>
                <span className="text-zinc-500">=</span>
                <span className="text-emerald-400">&quot;https://flow-core-digital-9gbr.vercel.app/sdk.js&quot;</span>
                <span className="text-zinc-500">&gt;&lt;/</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
                {"\n\n"}
                {/* FlowCore Initialization tag */}
                <span className="text-zinc-500">&lt;</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
                {"\n"}
                <span className="text-purple-400">FlowCore</span>
                <span className="text-zinc-400">.</span>
                <span className="text-blue-400">init</span>
                <span className="text-zinc-400">({`{`}</span>
                {"\n"}
                <span className="text-zinc-300">    </span>
                <span className="text-teal-400">organizationSlug</span>
                <span className="text-zinc-400">:</span>
                <span className="text-zinc-300"> </span>
                <span className="text-emerald-400">&quot;{slug}&quot;</span>
                {"\n"}
                <span className="text-zinc-400">{`});`}</span>
                {"\n"}
                <span className="text-zinc-500">&lt;/</span>
                <span className="text-sky-400">script</span>
                <span className="text-zinc-500">&gt;</span>
              </code>
            </pre>
          </div>
        </div>

        {/* Copy Integration Code Button */}
        <Button
          type="button"
          onClick={handleCopyCode}
          className="w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10 transition-all active:translate-y-px"
          aria-label="Copy complete integration snippet"
        >
          {copiedCode ? (
            <>
              <Check className="size-4 text-primary-foreground" />
              Snippet Copied!
            </>
          ) : (
            <>
              <Globe className="size-4" />
              Copy Integration Code
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

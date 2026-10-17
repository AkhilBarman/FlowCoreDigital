"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  Code,
  ShieldAlert,
  Sparkles,
  SlidersHorizontal,
  Plus,
  Trash2,
  Save,
  Layers,
  FileText,
  Calendar,
  ListFilter,
  CheckCircle2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  CustomFormField,
  FormConfig,
  generateSnippetCode,
  parseFormConfig,
} from "@/lib/form-config";

interface WebsiteIntegrationProps {
  slug: string | null;
  initialConfig?: unknown;
  businessType?: string | null;
}

export function WebsiteIntegration({
  slug,
  initialConfig,
  businessType,
}: WebsiteIntegrationProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [activePanel, setActivePanel] = useState<"snippet" | "customize" | null>(null);

  const togglePanel = (panel: "snippet" | "customize") => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const [config, setConfig] = useState<FormConfig>(() =>
    parseFormConfig(initialConfig, businessType)
  );

  const [newService, setNewService] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!slug) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/[0.05] p-4 text-sm text-destructive">
        <ShieldAlert className="size-5 shrink-0 text-destructive" />
        <p className="font-medium">No active organization found.</p>
      </div>
    );
  }

  const autoRenderCode = generateSnippetCode(slug, config);

  const handleCopyCode = () => {
    void navigator.clipboard.writeText(autoRenderCode);
    setCopiedCode(true);
    toast.success("Integration snippet copied to clipboard!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleAddService = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newService.trim();
    if (!trimmed) return;
    if (config.services.includes(trimmed)) {
      toast.info("This option already exists.");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      services: [...prev.services, trimmed],
    }));
    setNewService("");
  };

  const handleRemoveService = (serviceToRemove: string) => {
    if (config.services.length <= 1) {
      toast.error("You must have at least one service option.");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s !== serviceToRemove),
    }));
  };

  const handleAddCustomField = () => {
    const newId = "field_" + Math.random().toString(36).substring(2, 7);
    const newField: CustomFormField = {
      id: newId,
      label: "New Field",
      type: "text",
      placeholder: "",
      required: false,
    };
    setConfig((prev) => ({
      ...prev,
      customFields: [...prev.customFields, newField],
    }));
  };

  const handleUpdateCustomField = (index: number, updates: Partial<CustomFormField>) => {
    setConfig((prev) => {
      const nextFields = [...prev.customFields];
      nextFields[index] = { ...nextFields[index], ...updates };
      return { ...prev, customFields: nextFields };
    });
  };

  const handleRemoveCustomField = (index: number) => {
    setConfig((prev) => {
      const nextFields = [...prev.customFields];
      nextFields.splice(index, 1);
      return { ...prev, customFields: nextFields };
    });
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/organization/settings/form-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save form settings");
      }

      setSavedSuccess(true);
      toast.success("Website form configuration saved! Live snippets updated.");
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error saving form settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:gap-4 w-full">
      <div className="shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/15">
        <Code className="size-5" />
      </div>
      <div className="min-w-0 w-full flex-1 space-y-6">
        {/* Header & Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Website Form Builder &amp; Integration
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-400 border border-sky-500/20">
                <Sparkles className="size-3" /> Form Studio v1.2
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Customize the titles, services, and fields for your website enquiry form. Copy the
              one-line embed script to deploy.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant={activePanel === "customize" ? "default" : "outline"}
              size="sm"
              onClick={() => togglePanel("customize")}
              className={cn(
                "h-8 gap-1.5 text-xs cursor-pointer shadow-sm w-full sm:w-auto justify-center transition-all",
                activePanel === "customize" && "ring-2 ring-primary/30"
              )}
            >
              <SlidersHorizontal className="size-3.5" />
              Customize Fields
              {activePanel === "customize" && <X className="size-3 ml-0.5 opacity-70" />}
            </Button>

            <Button
              type="button"
              variant={activePanel === "snippet" ? "default" : "outline"}
              size="sm"
              onClick={() => togglePanel("snippet")}
              className={cn(
                "h-8 gap-1.5 text-xs cursor-pointer shadow-sm w-full sm:w-auto justify-center transition-all",
                activePanel === "snippet" && "ring-2 ring-primary/30"
              )}
            >
              <Code className="size-3.5" />
              Embed Snippet
              {activePanel === "snippet" && <X className="size-3 ml-0.5 opacity-70" />}
            </Button>
          </div>
        </div>

        {/* Full-width Centered Preview when no panel is opened */}
        {!activePanel && (
          <div className="w-full max-w-xl mx-auto pt-2 animate-in fade-in duration-200">
            <LiveFormPreviewCard config={config} />
          </div>
        )}

        {/* Side-by-side Layout when either Customize or Embed Snippet is opened */}
        {activePanel !== null && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-200">
            {/* Left Column (7/12 cols): Active Panel (Customize Fields or Embed Snippet) */}
            <div className="lg:col-span-7 space-y-5">
              {activePanel === "customize" && (
                <div className="space-y-5 rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <SlidersHorizontal className="size-3.5 text-primary" /> Form Content &amp; Fields
                    </span>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveConfig}
                        disabled={saving}
                        className="flex-1 sm:flex-initial h-8 gap-1.5 text-xs font-semibold cursor-pointer shadow-sm justify-center"
                      >
                        {savedSuccess ? (
                          <>
                            <Check className="size-3.5 text-emerald-400" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Save className="size-3.5" />
                            <span>{saving ? "Saving..." : "Save Form Settings"}</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setActivePanel(null)}
                        className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer shrink-0"
                        title="Close Customize Fields"
                      >
                        <X className="size-3.5" />
                        <span className="hidden sm:inline">Close</span>
                      </Button>
                    </div>
                  </div>

                  {/* Form Copy Inputs */}
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="form-title" className="text-xs font-semibold text-foreground">
                        Form Heading / Title
                      </Label>
                      <Input
                        id="form-title"
                        value={config.title}
                        onChange={(e) => setConfig((prev) => ({ ...prev, title: e.target.value }))}
                        placeholder="e.g. Book Your Styling & Beauty Session"
                        className="mt-1.5 h-8.5 text-xs"
                      />
                    </div>

                    <div>
                      <Label htmlFor="form-subtitle" className="text-xs font-semibold text-foreground">
                        Form Subtitle / Instructions
                      </Label>
                      <Input
                        id="form-subtitle"
                        value={config.subtitle}
                        onChange={(e) => setConfig((prev) => ({ ...prev, subtitle: e.target.value }))}
                        placeholder="e.g. Leave your details and our team will get back to you shortly."
                        className="mt-1.5 h-8.5 text-xs"
                      />
                    </div>

                    <div className="pt-1">
                      <Label htmlFor="form-button" className="text-xs font-semibold text-foreground">
                        Button Label
                      </Label>
                      <Input
                        id="form-button"
                        value={config.buttonText}
                        onChange={(e) => setConfig((prev) => ({ ...prev, buttonText: e.target.value }))}
                        placeholder="e.g. Book Appointment"
                        className="mt-1.5 h-8.5 text-xs max-w-sm"
                      />
                      <p className="text-[11px] text-muted-foreground mt-1.5">
                        Button color, styling, and typography automatically adapt to your website&apos;s CSS styles.
                      </p>
                    </div>
                  </div>

                  {/* Services / Treatments Options Manager */}
                  <div className="space-y-3 pt-3 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <ListFilter className="size-3.5 text-primary" /> Service / Treatment Options
                        </Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          These populate the primary service dropdown in your form.
                        </p>
                      </div>
                    </div>

                    {/* Pills List */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {config.services.map((service) => (
                        <span
                          key={service}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/30 px-2.5 py-1 text-xs font-medium text-foreground"
                        >
                          <span>{service}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveService(service)}
                            className="text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                            title="Remove option"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Add New Service Input */}
                    <form onSubmit={handleAddService} className="flex items-center gap-2 pt-1">
                      <Input
                        value={newService}
                        onChange={(e) => setNewService(e.target.value)}
                        placeholder="+ Add service (e.g. Keratin Therapy, Trial Pass)..."
                        className="h-8.5 text-xs flex-1"
                      />
                      <Button type="submit" variant="secondary" size="sm" className="h-8.5 text-xs gap-1 cursor-pointer">
                        <Plus className="size-3.5" /> Add
                      </Button>
                    </form>
                  </div>

                  {/* Additional Custom Fields Builder */}
                  <div className="space-y-3 pt-3 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Layers className="size-3.5 text-primary" /> Custom Form Fields
                        </Label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Add extra fields your business requires (e.g. Special Notes, Preferred Date).
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddCustomField}
                        className="h-7 text-xs gap-1 cursor-pointer"
                      >
                        <Plus className="size-3" /> Add Field
                      </Button>
                    </div>

                    {config.customFields.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
                        No custom fields added yet. The form uses standard Name, Phone, Email &amp; Service.
                      </div>
                    ) : (
                      <div className="space-y-2.5 pt-1">
                        {config.customFields.map((field, idx) => (
                          <div
                            key={field.id}
                            className="flex flex-col sm:flex-row items-start sm:items-center gap-2 rounded-xl border border-border/60 bg-muted/15 p-2.5 shadow-2xs"
                          >
                            <div className="flex-1 w-full space-y-1">
                              <Input
                                value={field.label}
                                onChange={(e) =>
                                  handleUpdateCustomField(idx, {
                                    label: e.target.value,
                                    id: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 30),
                                  })
                                }
                                placeholder="Field Label (e.g. Special Requests)"
                                className="h-8 text-xs font-medium"
                              />
                            </div>

                            <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                              <select
                                value={field.type}
                                onChange={(e) =>
                                  handleUpdateCustomField(idx, {
                                    type: e.target.value as CustomFormField["type"],
                                  })
                                }
                                className="h-8 rounded-lg border border-border/70 bg-background px-2 text-xs font-medium text-foreground outline-none flex-1 sm:flex-initial"
                              >
                                <option value="text">Short Text</option>
                                <option value="textarea">Long Textarea</option>
                                <option value="date">Date Picker</option>
                              </select>

                              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  onChange={(e) => handleUpdateCustomField(idx, { required: e.target.checked })}
                                  className="rounded border-border/70"
                                />
                                <span>Req</span>
                              </label>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveCustomField(idx)}
                                className="size-7 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                                title="Delete Field"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activePanel === "snippet" && (
                <div className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Code className="size-3.5 text-primary" /> Generated Embed Code
                    </span>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyCode}
                        className="h-8 gap-1.5 cursor-pointer shadow-sm text-xs"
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

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setActivePanel(null)}
                        className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer shrink-0"
                        title="Close Embed Snippet"
                      >
                        <X className="size-3.5" />
                        <span className="hidden sm:inline">Close</span>
                      </Button>
                    </div>
                  </div>

                  <div className="relative w-full max-w-full overflow-hidden rounded-xl border border-border/60 bg-zinc-950">
                    <pre className="max-w-full overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-zinc-300 sm:text-xs">
                      <code className="select-all whitespace-pre">{autoRenderCode}</code>
                    </pre>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Add <code className="text-foreground bg-muted/40 px-1 py-0.5 rounded font-mono">&lt;div id=&quot;flowcore-enquiry&quot;&gt;&lt;/div&gt;</code> to your website page, then paste the script above before <code className="text-foreground bg-muted/40 px-1 py-0.5 rounded font-mono">&lt;/body&gt;</code>.
                  </p>
                </div>
              )}
            </div>

            {/* Right Column (5/12 cols): Live Form Preview (sticky on desktop) */}
            <div className="lg:col-span-5 lg:sticky lg:top-6">
              <LiveFormPreviewCard config={config} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function LiveFormPreviewCard({ config }: { config: FormConfig }) {
  return (
    <div className="w-full space-y-3 rounded-2xl border border-border/60 bg-background/50 p-4 sm:p-5 flex flex-col">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-sky-500" /> Live Form Preview
        </span>
        <span className="text-[11px] text-muted-foreground">Reacts in real time</span>
      </div>

      <div className="w-full flex-1 flex flex-col justify-center rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm space-y-4 text-left">
        <div>
          <h4 className="text-base font-bold text-foreground">{config.title || "Get in Touch"}</h4>
          {config.subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{config.subtitle}</p>
          )}
        </div>

        <div className="space-y-3">
          {/* Standard Name */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Your Full Name *
            </label>
            <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
              John Doe
            </div>
          </div>

          {/* Standard Phone & Email */}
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

          {/* Services Dropdown Preview */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Service / Goal *
            </label>
            <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-foreground font-medium flex items-center justify-between">
              <span>{config.services[0] || "Select Service"}</span>
              <span className="text-muted-foreground text-[10px]">▼ ({config.services.length} options)</span>
            </div>
          </div>

          {/* Custom Fields Preview */}
          {config.customFields.map((f) => (
            <div key={f.id} className="space-y-1 animate-in fade-in duration-150">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {f.label} {f.required && "*"}
              </label>
              {f.type === "textarea" ? (
                <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground h-14">
                  {f.placeholder || "Enter details..."}
                </div>
              ) : f.type === "date" ? (
                <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  <span>yyyy-mm-dd</span>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
                  {f.placeholder || "Enter " + f.label.toLowerCase()}
                </div>
              )}
            </div>
          ))}

          {/* Submit Button Preview */}
          <button
            type="button"
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm cursor-default transition-all duration-200"
          >
            {config.buttonText || "Send Enquiry"}
          </button>

          {/* Bottom logo badge */}
          <div className="flex items-center justify-center gap-1.5 pt-3 border-t border-border/40 text-[11px] text-muted-foreground">
            <svg className="size-3.5 text-primary" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Powered by <strong className="text-foreground">FlowCore</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}

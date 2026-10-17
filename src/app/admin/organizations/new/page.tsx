"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function NewOrganizationPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [businessType, setBusinessType] = useState<"Gym" | "Fitness_Studio" | "General">("General");

  async function onSubmit(formData: FormData) {
    setPending(true);
    try {
      const expiresRaw = String(formData.get("subscriptionExpiresAt") ?? "").trim();
      const paymentRaw = String(formData.get("paymentDueAt") ?? "").trim();

      const payload = {
        name: String(formData.get("name") ?? ""),
        ownerEmail: String(formData.get("ownerEmail") ?? ""),
        allowedEmails: String(formData.get("allowedEmails") ?? "")
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean),
        s1AutomationWebhookUrl:
          String(formData.get("s1AutomationWebhookUrl") ?? "").trim() || null,
        onboardingNotes:
          String(formData.get("onboardingNotes") ?? "").trim() || null,
        businessType: String(formData.get("businessType") ?? "General"),
        subscriptionExpiresAt: expiresRaw ? new Date(expiresRaw).toISOString() : null,
        paymentDueAt: paymentRaw ? new Date(paymentRaw).toISOString() : null,
      };

      const res = await fetch("/api/admin/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error ?? "Create failed");
      }

      toast.success("Organization created");
      router.push(`/admin/organizations/${body.organization.id}`);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Create failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <nav className="text-sm text-muted-foreground">
        <span>Organizations</span>
        <span aria-hidden> / </span>
        <span className="text-foreground">New organization</span>
      </nav>
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          New Organization
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Creates an isolated workspace tenant with webhook credentials and owner routing.
        </p>
      </div>

      <form action={onSubmit} className="space-y-6 rounded-2xl border border-border/60 bg-card/60 p-6 shadow-xs backdrop-blur-md sm:p-8">
        <div className="space-y-2">
          <Label htmlFor="name">Business name</Label>
          <Input id="name" name="name" required placeholder="Apex Fitness Studio" className="h-9.5 rounded-xl border-border/70 bg-card/60" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ownerEmail">Owner email</Label>
          <Input
            id="ownerEmail"
            name="ownerEmail"
            type="email"
            required
            placeholder="owner@business.com"
          />
          <p className="text-xs text-muted-foreground">
            First Clerk user with this email is linked automatically on sign-in.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="businessType">Business Type</Label>
          <Select
            value={businessType}
            onValueChange={(val) => {
              if (val === "Gym" || val === "Fitness_Studio" || val === "General") {
                setBusinessType(val);
              }
            }}
          >
            <SelectTrigger id="businessType" className="w-full">
              <SelectValue placeholder="Select business type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Gym">Gym</SelectItem>
              <SelectItem value="Fitness_Studio">Fitness Studio</SelectItem>
              <SelectItem value="General">General</SelectItem>
            </SelectContent>
          </Select>
          <input type="hidden" name="businessType" value={businessType} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="allowedEmails">Additional user emails (comma separated)</Label>
          <Input
            id="allowedEmails"
            name="allowedEmails"
            placeholder="coach@business.com, frontdesk@business.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s1AutomationWebhookUrl">S1 Automation Webhook URL</Label>
          <Input
            id="s1AutomationWebhookUrl"
            name="s1AutomationWebhookUrl"
            type="url"
            placeholder="https://hook.make.com/..."
          />
          <p className="text-xs text-muted-foreground">
            FlowCore POSTs new leads here after public intake saves to the database.
          </p>
        </div>
        <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground uppercase tracking-wider">Default Subscription Settings</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              🟡 Trial (Growth — $39/mo)
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="subscriptionExpiresAt" className="text-xs">Initial Expiry Date (Optional)</Label>
              <Input
                id="subscriptionExpiresAt"
                name="subscriptionExpiresAt"
                type="datetime-local"
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentDueAt" className="text-xs">Payment Due Date (Optional)</Label>
              <Input
                id="paymentDueAt"
                name="paymentDueAt"
                type="datetime-local"
                className="text-xs"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="onboardingNotes">Onboarding notes (internal)</Label>
          <Textarea id="onboardingNotes" name="onboardingNotes" rows={4} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create organization"}
        </Button>
      </form>
    </div>
  );
}

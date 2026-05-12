"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function NewOrganizationPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    try {
      const payload = {
        name: String(formData.get("name") ?? ""),
        ownerEmail: String(formData.get("ownerEmail") ?? ""),
        allowedEmails: String(formData.get("allowedEmails") ?? "")
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean),
        makeWebhookUrl: String(formData.get("makeWebhookUrl") ?? "").trim() || null,
        makeStopWebhookUrl:
          String(formData.get("makeStopWebhookUrl") ?? "").trim() || null,
        onboardingNotes:
          String(formData.get("onboardingNotes") ?? "").trim() || null,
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New organization</h1>
        <p className="text-sm text-muted-foreground">
          Creates an isolated tenant with webhook credentials and owner routing.
        </p>
      </div>

      <form action={onSubmit} className="space-y-5 rounded-xl border bg-card p-6">
        <div className="space-y-2">
          <Label htmlFor="name">Business name</Label>
          <Input id="name" name="name" required placeholder="Apex Fitness Studio" />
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
          <Label htmlFor="allowedEmails">Additional user emails (comma separated)</Label>
          <Input
            id="allowedEmails"
            name="allowedEmails"
            placeholder="coach@business.com, frontdesk@business.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="makeWebhookUrl">Make.com new-lead webhook URL</Label>
          <Input
            id="makeWebhookUrl"
            name="makeWebhookUrl"
            placeholder="https://hook.make.com/..."
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="makeStopWebhookUrl">Make.com stop-automation webhook URL</Label>
          <Input
            id="makeStopWebhookUrl"
            name="makeStopWebhookUrl"
            placeholder="https://hook.make.com/..."
          />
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

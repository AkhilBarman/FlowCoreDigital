"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Organization } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Settings form only needs editable columns (not counts / slug / webhook secret). */
export type OrganizationSettingsFormModel = Pick<
  Organization,
  | "id"
  | "name"
  | "ownerEmail"
  | "allowedEmails"
  | "s1AutomationWebhookUrl"
  | "onboardingNotes"
>;

export function OrgSettingsForm({
  organization,
}: {
  organization: OrganizationSettingsFormModel;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const allowedEmailsInitial = useMemo(
    () => organization.allowedEmails.join(", "),
    [organization.allowedEmails],
  );

  async function onSubmit(formData: FormData) {
    setPending(true);
    try {
      const payload = {
        name: String(formData.get("name") ?? "").trim(),
        ownerEmail: String(formData.get("ownerEmail") ?? "").trim(),
        allowedEmails: String(formData.get("allowedEmails") ?? "")
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean),
        s1AutomationWebhookUrl:
          String(formData.get("s1AutomationWebhookUrl") ?? "").trim() || null,
        onboardingNotes:
          String(formData.get("onboardingNotes") ?? "").trim() || null,
      };

      const res = await fetch(`/api/admin/organizations/${organization.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error ?? "Update failed");
      }

      toast.success("Organization updated");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <form action={onSubmit} className="space-y-5 rounded-xl border bg-card p-6">
      <div className="text-sm font-medium">Organization settings</div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Business name</Label>
          <Input id="name" name="name" required defaultValue={organization.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ownerEmail">Owner email</Label>
          <Input
            id="ownerEmail"
            name="ownerEmail"
            type="email"
            required
            defaultValue={organization.ownerEmail}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="allowedEmails">Additional user emails (comma separated)</Label>
        <Input
          id="allowedEmails"
          name="allowedEmails"
          defaultValue={allowedEmailsInitial}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="s1AutomationWebhookUrl">S1 Automation Webhook URL</Label>
        <Input
          id="s1AutomationWebhookUrl"
          name="s1AutomationWebhookUrl"
          type="url"
          placeholder="https://hook.make.com/..."
          defaultValue={organization.s1AutomationWebhookUrl ?? ""}
        />
        <p className="text-xs text-muted-foreground">
          FlowCore calls this after a lead is saved via public intake. Leave empty to
          skip outbound automation.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="onboardingNotes">Onboarding notes (internal)</Label>
        <Textarea
          id="onboardingNotes"
          name="onboardingNotes"
          rows={4}
          defaultValue={organization.onboardingNotes ?? ""}
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

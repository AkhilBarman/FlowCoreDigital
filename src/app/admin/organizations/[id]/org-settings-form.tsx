"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Organization } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Settings form only needs editable columns (not counts / slug / webhook secret). */
export type OrganizationSettingsFormModel = Pick<
  Organization,
  | "id"
  | "name"
  | "ownerEmail"
  | "allowedEmails"
  | "s1AutomationWebhookUrl"
  | "onboardingNotes"
  | "businessType"
>;

export function OrgSettingsForm({
  organization,
}: {
  organization: OrganizationSettingsFormModel;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [businessType, setBusinessType] = useState(organization.businessType ?? "General");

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
        businessType: String(formData.get("businessType") ?? "General"),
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

  async function handleDelete() {
    if (confirmName !== organization.name) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/organizations/${organization.id}`, {
        method: "DELETE",
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error ?? "Deletion failed");
      }

      toast.success("Organization successfully deleted");
      setIsDeleteDialogOpen(false);
      router.push("/admin");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Deletion failed");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form action={onSubmit} className="space-y-5 rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Organization settings</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Edit tenant configuration, automation, and internal notes.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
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

      {/* Danger Zone */}
      <div className="rounded-2xl border border-destructive/30 bg-destructive/[0.02] p-4 shadow-sm sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-destructive">Danger Zone</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Permanently delete this organization, all of its leads, follow-ups, reports, and sync sessions. This action cannot be undone.
          </p>
        </div>

        <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setConfirmName("");
        }}>
          <DialogTrigger render={<Button variant="destructive" size="sm" />}>
            Delete Organization
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-destructive">Delete Organization</DialogTitle>
              <DialogDescription className="space-y-3 pt-2 text-muted-foreground">
                <p>
                  Are you absolutely sure you want to delete <span className="font-semibold text-foreground">{organization.name}</span>?
                </p>
                <p>
                  This will permanently delete the tenant, all associated leads, follow-ups, and reports. All linked client users will immediately lose access and require full re-onboarding.
                </p>
                <p>
                  Please type <span className="font-mono text-foreground font-semibold bg-muted px-1.5 py-0.5 rounded">{organization.name}</span> to confirm.
                </p>
              </DialogDescription>
            </DialogHeader>

            <div className="py-2">
              <Input
                placeholder="Type organization name to confirm"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                className="w-full"
              />
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setConfirmName("");
                }}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting || confirmName !== organization.name}
              >
                {isDeleting ? "Deleting…" : "Permanently Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}



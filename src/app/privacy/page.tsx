import Link from "next/link";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | FlowCore Digital",
  description: "Privacy Policy and Google API Services User Data Policy disclosure for FlowCore Digital.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50 px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <FlowCoreLogo size="sm" />
            <span className="text-base font-semibold text-foreground">FlowCore Digital</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="space-y-4">
          <div className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Legal & Compliance
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: October 17, 2026</p>
        </div>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">1. Introduction</h2>
            <p>
              FlowCore Digital (&ldquo;FlowCore&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) provides
              lead management, automation, and email communication infrastructure for businesses. We respect your
              privacy and are committed to protecting the personal data of our users, their clients, and website visitors.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">2. Information We Collect</h2>
            <p>We collect and process the following categories of information:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong className="text-foreground">Account Information:</strong> Name, business name, and email address provided during account creation and authentication.</li>
              <li><strong className="text-foreground">Lead & Customer Data:</strong> Contact details (name, email, phone number, service interest, notes) submitted through client enquiry forms or webhooks.</li>
              <li><strong className="text-foreground">Integration Credentials:</strong> Encrypted tokens or credentials required to dispatch outbound communications on your behalf (via OAuth 2.0 or SMTP).</li>
            </ul>
          </section>

          <section className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-6 text-foreground">
            <h2 className="text-lg font-semibold text-primary sm:text-xl">
              3. Google API Services User Data Policy Disclosure
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              FlowCore Digital allows users to integrate their Google account using OAuth 2.0 to send automated welcome
              emails and follow-up sequences directly from their own address.
            </p>
            <div className="space-y-2 text-sm sm:text-base">
              <p>
                <strong className="text-foreground">Scope of Access:</strong> We request only the permissions necessary
                to deliver messages (<code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground font-mono break-all">https://www.googleapis.com/auth/gmail.send</code> and <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground font-mono break-all">https://www.googleapis.com/auth/userinfo.email</code>).
              </p>
              <p>
                <strong className="text-foreground">No Inbox Scanning or Reading:</strong> We do not read, view, parse,
                or analyze your incoming emails or inbox contents. We do not access contacts, calendar events, or Google Drive files.
              </p>
              <p>
                <strong className="text-foreground">Limited Use Compliance:</strong> FlowCore&apos;s use and transfer to any other
                app of information received from Google APIs will adhere to the{" "}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
                >
                  Google API Services User Data Policy
                </a>
                , including the Limited Use requirements.
              </p>
              <p>
                <strong className="text-foreground">No Human Review or Ad Targeting:</strong> We do not sell Google user data,
                we do not use Google user data for serving advertisements, and no humans read your email data unless you explicitly
                request troubleshooting or as required by law.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">4. How We Protect Your Data</h2>
            <p>
              All sensitive credentials, including OAuth access tokens, refresh tokens, and custom SMTP passwords,
              are symmetrically encrypted at rest using military-grade AES-256-GCM authenticated encryption.
              Multi-tenant workspace isolation is enforced on every database query.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">5. Data Retention & Revocation</h2>
            <p>
              You maintain full ownership of your data. You may disconnect your email integration at any time from your
              workspace Settings page, which permanently purges your encrypted tokens from our database. You can also
              revoke FlowCore&apos;s access directly from your Google Account Security settings.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">6. Contact Us</h2>
            <p>
              If you have any questions or concerns regarding this Privacy Policy or your personal information, please
              contact us at{" "}
              <a href="mailto:akhil@flowcoredigital.tech" className="text-primary underline">
                akhil@flowcoredigital.tech
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border/50 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} FlowCore Digital. All rights reserved.
      </footer>
    </div>
  );
}

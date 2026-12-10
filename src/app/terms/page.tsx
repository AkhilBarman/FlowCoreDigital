import Link from "next/link";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service | FlowCore Digital",
  description: "Terms of Service governing the use of the FlowCore Digital platform.",
};

export default function TermsPage() {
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
            Legal & Terms
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Last updated: October 17, 2026</p>
        </div>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">1. Acceptance of Terms</h2>
            <p>
              By accessing or using the FlowCore Digital platform (&ldquo;Service&rdquo;), you agree to be bound by these
              Terms of Service (&ldquo;Terms&rdquo;). If you are using the Service on behalf of an organization or business,
              you represent that you have the authority to bind that entity to these Terms.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">2. Description of Service</h2>
            <p>
              FlowCore Digital provides inbound lead capture, CRM pipeline management, email automation, and reporting
              tools designed for service businesses. We reserve the right to improve, update, or modify parts of the
              Service to maintain security and reliability.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">3. User Responsibilities & Acceptable Use</h2>
            <p>You agree not to use the Service to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Send unsolicited bulk emails (SPAM) or violate the CAN-SPAM Act, GDPR, or applicable anti-spam laws.</li>
              <li>Impersonate individuals or organizations without authorization.</li>
              <li>Attempt to reverse-engineer, exploit, or bypass authentication or tenant isolation safeguards.</li>
              <li>Transmit malware, malicious scripts, or unlawful content.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">4. Third-Party Integrations</h2>
            <p>
              The Service integrates with third-party providers including Google Workspace, Microsoft 365, and custom SMTP
              relays. Your use of such third-party services is subject to their respective terms and policies. FlowCore
              Digital is not responsible for suspensions or restrictions placed on your third-party accounts by those providers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">5. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, FlowCore Digital shall not be liable for any indirect, incidental,
              special, or consequential damages resulting from your use of or inability to use the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">6. Contact Information</h2>
            <p>
              Questions regarding these Terms should be sent to{" "}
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

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Clock3, Inbox, Mail } from "lucide-react";
import { siteUrl } from "../site";

const title = "Automated Lead Follow-Up for Service Businesses";
const description =
  "See how FlowCore Digital captures website enquiries, sends welcome and follow-up emails, and gives your team one place to track who is still waiting.";
const path = "/automated-lead-follow-up";
const demoLink = "mailto:akhil@flowcoredigital.tech?subject=FlowCore%20walkthrough";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteUrl + path },
  openGraph: {
    type: "website",
    url: siteUrl + path,
    title,
    description,
    siteName: "FlowCore Digital",
  },
};

const workflow = [
  {
    icon: Inbox,
    title: "Capture the enquiry",
    description:
      "Add your FlowCore enquiry form to your site. When someone asks for a quote, their contact details and request appear in your workspace.",
  },
  {
    icon: Mail,
    title: "Reply while you're busy",
    description:
      "Send a welcome email from your connected mailbox. For eligible leads, FlowCore can send two scheduled follow-ups using the templates you set.",
  },
  {
    icon: Check,
    title: "Stop when the outcome is clear",
    description:
      "Open the lead before calling and check its email history. Mark it Joined or Not Interested to stop scheduled follow-ups.",
  },
];

const questions = [
  {
    question: "When do follow-up emails go out?",
    answer:
      "For eligible leads, the first follow-up becomes due 24 hours after the enquiry. The second becomes due 48 hours after the first follow-up is sent. FlowCore processes due messages on its scheduled runs, so the exact send time can vary.",
  },
  {
    question: "Can I send from my own business email address?",
    answer:
      "Yes. Connect a Gmail or Microsoft mailbox, or configure an SMTP provider, in your FlowCore workspace. You can customize your welcome and follow-up templates before sending.",
  },
  {
    question: "What if someone has already booked or declined?",
    answer:
      "Update their lead status to Joined or Not Interested. Those statuses take the lead out of the automated follow-up queue.",
  },
  {
    question: "Where can my team see what happened to an enquiry?",
    answer:
      "Open the lead in the client portal to see its details, current status and outreach history. Reports summarize activity across the workspace.",
  },
];

export default function AutomatedLeadFollowUpPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="text-sm font-bold tracking-tight sm:text-base">
            FlowCore Digital
          </Link>
          <Link href="/sign-in" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </header>

      <main>
        <section className="border-b border-border bg-gradient-to-b from-primary/10 to-background">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div>
              <h1 className="max-w-xl text-4xl font-extrabold tracking-tight sm:text-5xl">
                Automated lead follow-up for service businesses
              </h1>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                A quote request comes in while you’re with a customer. FlowCore captures it, sends a welcome email from your connected mailbox, and shows your team who still needs a reply.
              </p>
              <a href={demoLink} className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
                Request a walkthrough <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </div>

            <figure className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
              <figcaption className="flex items-center gap-2 border-b border-border px-5 py-4 text-xs font-medium text-muted-foreground sm:px-6">
                <Inbox aria-hidden="true" className="size-4 text-primary" /> Example enquiry
              </figcaption>
              <div className="px-5 py-6 sm:px-6">
                <p className="text-xl font-bold tracking-tight">Office cleaning quote</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Morgan asks for a weekly service estimate after closing.
                </p>
                <ol className="mt-6 space-y-4 border-l border-primary/35 pl-4 text-sm">
                  <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs text-muted-foreground">18:42</span>
                    <span>Website enquiry received</span>
                  </li>
                  <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs text-muted-foreground">18:42</span>
                    <span>Welcome email sent</span>
                  </li>
                  <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Clock3 aria-hidden="true" className="size-4 text-primary" />
                    <span>First follow-up due the next day</span>
                  </li>
                </ol>
              </div>
              <div className="flex items-start gap-2 border-t border-border bg-muted/50 px-5 py-4 text-sm font-medium sm:px-6">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                Your team marks Morgan Joined. Follow-ups stop.
              </div>
            </figure>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight">From first enquiry to next action</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {workflow.map(({ icon: Icon, title, description }) => (
              <li key={title} className="rounded-xl border border-border bg-card p-6">
                <Icon aria-hidden="true" className="mb-4 size-6 text-primary" />
                <h3 className="font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 space-y-6">
            <figure className="overflow-hidden rounded-xl border border-border bg-card">
              <Image
                src="/product/lead-workflow.webp"
                alt="FlowCore Leads screen showing which pipeline stages keep follow-ups active and which stop them."
                width={1117}
                height={301}
                sizes="(max-width: 1024px) 100vw, 1088px"
                className="h-auto w-full"
              />
              <figcaption className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                In Leads, the automation rules show which stages keep follow-ups active and which stop them.
              </figcaption>
            </figure>
            <figure className="overflow-hidden rounded-xl border border-border bg-card">
              <Image
                src="/product/reporting-overview.webp"
                alt="FlowCore Reports overview with date filters and cards for total leads, contacted leads, joined customers, and snapshot days."
                width={1165}
                height={350}
                sizes="(max-width: 1024px) 100vw, 1088px"
                className="h-auto w-full"
              />
              <figcaption className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                In Reports, compare captured enquiries with leads contacted and customers joined over a selected date range.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="border-y border-border bg-muted/35">
          <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight">Questions about automated follow-up</h2>
            <dl className="mt-6 divide-y divide-border">
              {questions.map(({ question, answer }) => (
                <div key={question} className="py-5">
                  <dt className="font-semibold">{question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight">See what happens after someone hits Send</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">
            Tell us how enquiries reach your business today. We’ll walk through what your team would see in FlowCore.
          </p>
          <a href={demoLink} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
            Request a walkthrough <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </section>
      </main>
    </div>
  );
}

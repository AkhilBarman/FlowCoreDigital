"use client";

import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased">
      {/* Top Navigation */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-md px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
          >
            <FlowCoreLogo size="sm" />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              FlowCore
            </span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Back to home
          </Link>
        </div>
      </header>

      {/* Main Authentication Card Container */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Sign in to your workspace
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Enter your verified email to access your lead pipeline and automations.
            </p>
          </div>

          <div className="flex justify-center">
            <SignIn
              fallbackRedirectUrl="/auth-callback"
              signUpUrl="/sign-up"
              oidcPrompt="select_account"
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "rounded-2xl border border-border/80 bg-card shadow-sm backdrop-blur-none",
                },
              }}
            />
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-border/40 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} FlowCore Digital. Secure enterprise multi-tenant platform.
      </footer>
    </div>
  );
}

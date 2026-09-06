"use client";

import { SignIn } from "@clerk/nextjs";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10 text-slate-900">
      <SignIn
        fallbackRedirectUrl="/auth-callback"
        signUpUrl="/sign-up"
        oidcPrompt="select_account"
      />
    </div>
  );
}

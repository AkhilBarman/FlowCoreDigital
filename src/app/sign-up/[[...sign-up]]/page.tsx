"use client";

import { SignUp } from "@clerk/nextjs";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10 text-slate-900">
      <SignUp
        fallbackRedirectUrl="/auth-callback"
        signInUrl="/sign-in"
        oidcPrompt="select_account"
      />
    </div>
  );
}

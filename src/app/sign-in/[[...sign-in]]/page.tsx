import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10 text-slate-900">
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
        appearance={{
          baseTheme: "light",
          variables: {
            colorBackground: "hsl(0 0% 100%)",
            colorInputBackground: "hsl(0 0% 100%)",
          },
        }}
      />
    </div>
  );
}

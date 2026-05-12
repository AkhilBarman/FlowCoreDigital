import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10 text-slate-900">
      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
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

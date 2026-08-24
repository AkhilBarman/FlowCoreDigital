import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { syncAppUser } from "@/lib/user-sync";
import { LandingPage } from "@/components/marketing/landing-page";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await syncAppUser();

  if (user) {
    if (user.role === UserRole.SUPER_ADMIN) {
      redirect("/admin");
    }
    redirect("/dashboard");
  }

  return <LandingPage signedIn={false} />;
}

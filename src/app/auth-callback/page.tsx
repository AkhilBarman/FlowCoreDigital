import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { syncAppUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

export default async function AuthCallbackPage() {
  const user = await syncAppUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (user.role === UserRole.SUPER_ADMIN) {
    redirect("/admin");
  }

  redirect("/dashboard");
}

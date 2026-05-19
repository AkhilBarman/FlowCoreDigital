import { redirect } from "next/navigation";
import { syncAppUser } from "@/lib/user-sync";
import { DashboardChrome } from "@/components/dashboard/dashboard-chrome";

export async function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await syncAppUser();
  if (!user) {
    redirect("/sign-in");
  }

  return <DashboardChrome user={user}>{children}</DashboardChrome>;
}

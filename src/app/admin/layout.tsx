import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/user-sync";
import { AdminChrome } from "@/components/admin/admin-chrome";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireSuperAdmin();
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message === "Forbidden") {
      redirect("/dashboard?notice=admin_access");
    }
    if (message === "Unauthorized") {
      redirect("/sign-in?redirect_url=%2Fadmin");
    }
    throw e;
  }

  return <AdminChrome>{children}</AdminChrome>;
}

import { Suspense } from "react";
import { DashboardShellFallback } from "@/components/dashboard/dashboard-shell-fallback";
import { DashboardShell } from "./_components/dashboard-shell";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardShellFallback />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}

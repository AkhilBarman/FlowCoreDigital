import { Suspense } from "react";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import { ReportsContent } from "./reports-content";

export default function ReportsPage() {
  return (
    <Suspense fallback={<DashboardLoadingView />}>
      <ReportsContent />
    </Suspense>
  );
}

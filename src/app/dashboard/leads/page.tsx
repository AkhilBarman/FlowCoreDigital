import { Suspense } from "react";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import { LeadsContent } from "./leads-content";

export default function LeadsPage() {
  return (
    <Suspense fallback={<DashboardLoadingView />}>
      <LeadsContent />
    </Suspense>
  );
}

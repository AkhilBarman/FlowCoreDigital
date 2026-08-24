import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { syncAppUser } from "@/lib/user-sync";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardLoadingView } from "@/components/dashboard/dashboard-loading-view";
import { DashboardOrgOverview } from "./_components/dashboard-org-overview";

type DashboardPageProps = {
  searchParams: Promise<{ notice?: string }>;
};

function AdminAccessNotice() {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3 text-sm shadow-sm backdrop-blur-md">
      <p className="font-medium text-foreground">Access not allowed</p>
      <p className="mt-1 text-muted-foreground">
        That area is restricted to the FlowCore platform team. If you believe this is a
        mistake, contact your administrator.
      </p>
    </div>
  );
}

export default async function DashboardHomePage({ searchParams }: DashboardPageProps) {
  const [{ notice }, user] = await Promise.all([searchParams, syncAppUser()]);

  if (user?.role === UserRole.SUPER_ADMIN) {
    redirect("/admin");
  }

  const showAdminAccessDenied = notice === "admin_access";
  const noticeEl = showAdminAccessDenied ? <AdminAccessNotice /> : null;

  if (!user?.organizationId) {
    return (
      <div className="space-y-6 sm:space-y-8">
        {noticeEl}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="overflow-hidden border-border/60 bg-card/70 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Welcome to FlowCore Digital</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                A calmer way to run enquiries, follow-ups, and customer outcomes—built
                for busy service teams.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Once your workspace is linked, you will see live pipeline health, follow-up
              status, and reporting here—everything in one place.
            </CardContent>
          </Card>
          <Card className="overflow-hidden border-border/60 bg-card/70 shadow-sm backdrop-blur-md transition-shadow hover:shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Connect your lead sources</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Your administrator handles setup
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Website forms, ads, and partner referrals can all flow into FlowCore. Your
              FlowCore administrator completes setup and shares next steps when your
              workspace is ready.
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {noticeEl}
      <Suspense fallback={<DashboardLoadingView />}>
        <DashboardOrgOverview orgId={user.organizationId} />
      </Suspense>
    </div>
  );
}

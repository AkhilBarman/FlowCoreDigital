import { subDays } from "date-fns";
import { FollowUpStatus, LeadStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { syncAppUser } from "@/lib/user-sync";
import { upsertOrgReportForUtcDate } from "@/lib/reports-service";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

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

  const showAdminAccessDenied =
    notice === "admin_access" && user?.role !== UserRole.SUPER_ADMIN;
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

  const orgId = user.organizationId;
  const since = subDays(new Date(), 7);

  const [
    totalLeads,
    newLeads,
    appointmentsBooked,
    joinedCustomers,
    pendingFollowUps,
  ] = await Promise.all([
    prisma.lead.count({ where: { organizationId: orgId } }),
    prisma.lead.count({
      where: {
        organizationId: orgId,
        createdAt: { gte: since },
      },
    }),
    prisma.lead.count({
      where: { organizationId: orgId, appointmentBooked: true },
    }),
    prisma.lead.count({
      where: {
        organizationId: orgId,
        OR: [{ joined: true }, { status: LeadStatus.JOINED }],
      },
    }),
    prisma.followUp.count({
      where: {
        status: FollowUpStatus.PENDING,
        lead: { organizationId: orgId },
      },
    }),
  ]);

  if (totalLeads > 0) {
    await upsertOrgReportForUtcDate(orgId, new Date(), {
      totalLeads,
      appointmentsBooked,
      joinedCustomers,
      pendingFollowUps,
    }).catch(() => {});
  }

  const stats = [
    { label: "Total leads", value: totalLeads, hint: "Every enquiry captured in your workspace" },
    { label: "New enquiries (7d)", value: newLeads, hint: "Leads captured in the last 7 days" },
    {
      label: "Appointments booked",
      value: appointmentsBooked,
      hint: "Prospects who chose a time with you",
    },
    {
      label: "Joined customers",
      value: joinedCustomers,
      hint: "People who became customers",
    },
    {
      label: "Follow-ups in flight",
      value: pendingFollowUps,
      hint: "Automated nudges still running",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {noticeEl}
      <DashboardOverview stats={stats} />
    </div>
  );
}

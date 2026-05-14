import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export default async function AdminHomePage() {
  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      ownerEmail: true,
      _count: { select: { leads: true, users: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Organizations</h1>
          <p className="text-sm text-muted-foreground">
            Create tenants, manage onboarding, and monitor lead volume platform-wide.
          </p>
        </div>
        <Link
          href="/admin/organizations/new"
          prefetch
          className={buttonVariants({ className: "inline-flex" })}
        >
          Create organization
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {organizations.map((org) => (
          <Card key={org.id} className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <span>{org.name}</span>
                <Link
                  href={`/admin/organizations/${org.id}/leads`}
                  prefetch
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Manage
                </Link>
              </CardTitle>
              <CardDescription>
                Owner {org.ownerEmail} · {org._count.leads} leads ·{" "}
                {org._count.users} synced users
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Slug{" "}
              <span className="font-mono text-foreground">{org.slug}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {organizations.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No organizations yet</CardTitle>
            <CardDescription>
              Create your first tenant to start ingesting leads via webhook.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/organizations/new"
              prefetch
              className={buttonVariants({ className: "inline-flex" })}
            >
              Create organization
            </Link>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

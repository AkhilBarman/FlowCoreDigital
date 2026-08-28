"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Search, Users, Inbox, Building2, ArrowRight } from "lucide-react";
import { SubscriptionStatus } from "@prisma/client";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SubscriptionStatusBadge,
  businessTypeLabel,
} from "@/components/subscription/subscription-status-badge";
import { cn } from "@/lib/utils";

export type AdminOrganizationRow = {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  businessType: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: string | null;
  leadCount: number;
  userCount: number;
};

export type AdminPlatformMetrics = {
  total: number;
  trial: number;
  active: number;
  pastDue: number;
  suspended: number;
  expired: number;
};

const STATUS_FILTERS: { label: string; value: SubscriptionStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Trial", value: SubscriptionStatus.TRIAL },
  { label: "Active", value: SubscriptionStatus.ACTIVE },
  { label: "Past Due", value: SubscriptionStatus.PAST_DUE },
  { label: "Suspended", value: SubscriptionStatus.SUSPENDED },
  { label: "Expired", value: SubscriptionStatus.EXPIRED },
];

function MetricCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-2 text-2xl font-bold tabular-nums", accent)}>{value}</p>
    </div>
  );
}

export function OrganizationsListClient({
  organizations,
  metrics,
}: {
  organizations: AdminOrganizationRow[];
  metrics: AdminPlatformMetrics;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatus | "ALL">("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter((org) => {
      const matchesStatus =
        statusFilter === "ALL" || org.subscriptionStatus === statusFilter;
      const matchesQuery =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.slug.toLowerCase().includes(q) ||
        org.ownerEmail.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [organizations, query, statusFilter]);

  return (
    <div className="space-y-8">
      {/* Platform overview */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Total orgs" value={metrics.total} />
        <MetricCard label="Trial" value={metrics.trial} accent="text-amber-600" />
        <MetricCard label="Active" value={metrics.active} accent="text-emerald-600" />
        <MetricCard label="Past due" value={metrics.pastDue} accent="text-orange-600" />
        <MetricCard label="Suspended" value={metrics.suspended} accent="text-rose-600" />
        <MetricCard label="Expired" value={metrics.expired} accent="text-zinc-500" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search name, slug, or owner email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
            aria-label="Search organizations"
          />
        </div>
        <Link
          href="/admin/organizations/new"
          prefetch
          className={cn(buttonVariants(), "shrink-0")}
        >
          Create organization
        </Link>
      </div>

      {/* Status filters */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatusFilter(f.value)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
              statusFilter === f.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Organization cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-12 text-center">
          <Building2 className="mx-auto mb-3 size-8 text-muted-foreground/40" />
          <p className="font-semibold text-foreground">
            {organizations.length === 0
              ? "No organizations yet"
              : "No organizations match your search"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {organizations.length === 0
              ? "Create your first tenant to start ingesting leads."
              : "Try a different search term or status filter."}
          </p>
          {organizations.length === 0 && (
            <Link
              href="/admin/organizations/new"
              className={cn(buttonVariants(), "mt-4 inline-flex")}
            >
              Create organization
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((org) => (
            <article
              key={org.id}
              className="flex flex-col rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm transition-all hover:border-border/80 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-foreground">
                    {org.name}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {org.ownerEmail}
                  </p>
                </div>
                <SubscriptionStatusBadge status={org.subscriptionStatus} size="sm" />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Business type</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {businessTypeLabel(org.businessType)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Slug</dt>
                  <dd className="mt-0.5 truncate font-mono text-foreground">{org.slug}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Expires</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {org.subscriptionExpiresAt
                      ? format(new Date(org.subscriptionExpiresAt), "MMM d, yyyy")
                      : "—"}
                  </dd>
                </div>
                <div className="flex items-end gap-3">
                  <div>
                    <dt className="text-muted-foreground">Leads</dt>
                    <dd className="mt-0.5 flex items-center gap-1 font-medium tabular-nums">
                      <Inbox className="size-3 text-muted-foreground" />
                      {org.leadCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Users</dt>
                    <dd className="mt-0.5 flex items-center gap-1 font-medium tabular-nums">
                      <Users className="size-3 text-muted-foreground" />
                      {org.userCount}
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-border/40 pt-4">
                <Link
                  href={`/admin/organizations/${org.id}`}
                  prefetch
                  className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
                >
                  Manage <ArrowRight className="size-3.5" />
                </Link>
                <Link
                  href={`/admin/organizations/${org.id}/leads`}
                  prefetch
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  View leads
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

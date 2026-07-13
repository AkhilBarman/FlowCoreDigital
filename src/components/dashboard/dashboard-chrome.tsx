"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import { memo, useCallback, useState } from "react";
import type { AppUser } from "@/lib/user-sync";
import { UserRole } from "@prisma/client";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/leads", label: "Leads" },
  { href: "/dashboard/reports", label: "Reports" },
  { href: "/dashboard/settings", label: "Settings" },
] as const;

export const DashboardChrome = memo(function DashboardChrome({
  user,
  children,
}: {
  user: AppUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hasOrg = Boolean(user.organizationId);
  const isSuperAdmin = user.role === UserRole.SUPER_ADMIN;
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/25">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-10">
            <Link
              href="/dashboard"
              prefetch={true}
              className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90 sm:gap-3"
            >
              <FlowCoreLogo size="md" />
              <div className="min-w-0 leading-tight">
                <div className="truncate text-sm font-semibold tracking-tight">
                  FlowCore Digital
                </div>
                <div className="truncate text-[11px] text-muted-foreground sm:text-xs">
                  Workspace
                </div>
              </div>
            </Link>

            <nav className="hidden items-center gap-0.5 md:flex">
              {links.map((l) => {
                const active =
                  l.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(l.href);
                const disabled = !hasOrg && l.href !== "/dashboard";
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch={!disabled}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-lg px-3 py-2 text-sm font-medium transition-[color,background-color,box-shadow] duration-150 will-change-transform",
                      active
                        ? "bg-muted/95 text-foreground shadow-sm ring-1 ring-border/60"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      disabled && "pointer-events-none opacity-35",
                    )}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              className={cn(
                buttonVariants({ variant: "outline", size: "icon-sm" }),
                "md:hidden",
              )}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((o) => !o)}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-8 ring-2 ring-border/60 shadow-sm sm:size-9",
                },
              }}
            />
          </div>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out md:hidden",
            mobileOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="min-h-0 overflow-hidden border-t border-border/40 bg-background/95 backdrop-blur-xl">
            <div className="flex flex-col gap-0.5 px-4 py-3">
              {links.map((l) => {
                const active =
                  l.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(l.href);
                const disabled = !hasOrg && l.href !== "/dashboard";
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch={!disabled}
                    onClick={closeMobile}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-muted text-foreground ring-1 ring-border/50"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      disabled && "pointer-events-none opacity-35",
                    )}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-5 sm:py-8">
        {!hasOrg ? (
          <div className="mb-6 animate-in fade-in duration-200 rounded-2xl border border-border/60 bg-card/60 p-5 shadow-sm backdrop-blur-md sm:p-6">
            {isSuperAdmin ? (
              <div className="space-y-3">
                <div className="text-base font-semibold tracking-tight text-foreground">
                  Platform administrator
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  You are not linked to a client workspace. Open the platform console for
                  organizations, onboarding, and analytics.
                </p>
                <Link
                  href="/admin"
                  prefetch={false}
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "inline-flex shadow-md shadow-primary/15",
                  )}
                >
                  Open platform console
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-base font-semibold tracking-tight text-foreground">
                  Finish onboarding
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Your account is not linked to an organization yet. Ask your FlowCore
                  administrator to add your verified sign-in email as the organization
                  owner or member, then refresh this page.
                </p>
              </div>
            )}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
});

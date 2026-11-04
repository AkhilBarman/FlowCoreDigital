"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings2,
  Menu,
  X,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { memo, useCallback, useState } from "react";
import type { AppUser } from "@/lib/user-sync";
import { UserRole } from "@prisma/client";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "Leads", icon: Users },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings2 },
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
    <div className="min-h-screen bg-background">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">

          {/* Left: Logo + Nav */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-6">
            <Link
              href="/dashboard"
              prefetch={true}
              className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-85"
            >
              <FlowCoreLogo size="md" />
              <div className="hidden min-w-0 leading-tight sm:block">
                <div className="truncate text-sm font-semibold tracking-tight text-foreground">
                  FlowCore
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  Workspace
                </div>
              </div>
            </Link>

            {/* Separator */}
            <div className="hidden h-5 w-px bg-border/60 md:block" />

            {/* Desktop nav */}
            <nav className="hidden items-center gap-1.5 md:flex rounded-2xl border border-border/60 bg-muted/30 p-1 backdrop-blur-sm">
              {links.map((l) => {
                const active =
                  l.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch={true}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                      active
                        ? "bg-background text-foreground shadow-2xs border border-border/70"
                        : "text-muted-foreground hover:bg-background/40 hover:text-foreground"
                    )}
                  >
                    <l.icon className="size-3.5 shrink-0" />
                    {l.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Avatar + Mobile toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className={cn(
                buttonVariants({ variant: "outline", size: "icon-sm" }),
                "md:hidden"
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
                  avatarBox: "size-8 ring-2 ring-border/50 shadow-sm",
                },
              }}
            />
          </div>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border/40 bg-background/98 backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-0.5 px-4 py-3">
                {links.map((l) => {
                  const active =
                    l.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      prefetch={true}
                      onClick={closeMobile}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors duration-150",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      <l.icon className="size-4.5 shrink-0" />
                      {l.label}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Page body ── */}
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Onboarding banner */}
        {!hasOrg && (
          <div className="mb-6 animate-in fade-in duration-200">
            {isSuperAdmin ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0 rounded-lg bg-amber-500/15 p-2">
                    <ShieldAlert className="size-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Platform administrator</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      You are not linked to a client workspace. Use the platform console to manage organizations.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin"
                  prefetch={false}
                  className={cn(buttonVariants({ size: "sm" }), "shrink-0 gap-1.5 shadow-sm")}
                >
                  Open console <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : (
              <div className="rounded-2xl border border-border/60 bg-card/60 p-5 sm:p-6">
                <p className="text-sm font-semibold text-foreground">Finish onboarding</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Your account is not linked to an organization yet. Ask your FlowCore
                  administrator to add your verified sign-in email as the organization
                  owner or member, then refresh this page.
                </p>
              </div>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
});

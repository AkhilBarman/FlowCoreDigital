"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Building2, Menu, Plus, X } from "lucide-react";
import { useCallback, useState } from "react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Organizations", icon: Building2, exact: true },
] as const;

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  function isActive(link: (typeof links)[number]) {
    if (link.exact) return pathname === link.href;
    return pathname.startsWith(link.href);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-6">
            <Link
              href="/admin"
              prefetch
              className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-85"
            >
              <FlowCoreLogo size="md" />
              <div className="hidden min-w-0 leading-tight sm:block">
                <div className="truncate text-sm font-semibold tracking-tight text-foreground">
                  FlowCore
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  Super Admin
                </div>
              </div>
            </Link>

            <div className="hidden h-5 w-px bg-border/60 md:block" />

            <nav className="hidden items-center gap-0.5 md:flex">
              {links.map((link) => {
                const active = isActive(link);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <link.icon className="size-4 shrink-0" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admin/organizations/new"
              prefetch
              className={cn(
                buttonVariants({ size: "sm" }),
                "hidden gap-1.5 sm:inline-flex"
              )}
            >
              <Plus className="size-3.5" />
              New org
            </Link>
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
                  avatarBox: "size-8 ring-2 ring-border/50 shadow-sm sm:size-9",
                },
              }}
            />
          </div>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out md:hidden",
            mobileOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
        >
          <div className="min-h-0 overflow-hidden border-t border-border/40 bg-background/95 backdrop-blur-xl">
            <div className="flex flex-col gap-1 px-4 py-3">
              {links.map((link) => {
                const active = isActive(link);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch
                    onClick={closeMobile}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <link.icon className="size-4" />
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/admin/organizations/new"
                prefetch
                onClick={closeMobile}
                className={cn(buttonVariants({ size: "sm" }), "mt-2 justify-center gap-1.5")}
              >
                <Plus className="size-3.5" />
                New organization
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">{children}</div>
    </div>
  );
}

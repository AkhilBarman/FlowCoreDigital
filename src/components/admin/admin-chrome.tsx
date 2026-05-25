"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import { useCallback, useState } from "react";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const links = [
    { href: "/admin", label: "Organizations" },
    { href: "/admin/organizations/new", label: "New organization" },
  ] as const;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-6 sm:gap-10">
            <Link
              href="/admin"
              prefetch
              className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90 sm:gap-3"
            >
              <FlowCoreLogo size="md" />
              <div className="min-w-0 leading-tight">
                <div className="truncate text-sm font-semibold tracking-tight">
                  FlowCore Digital
                </div>
                <div className="truncate text-xs text-muted-foreground">Super Admin</div>
              </div>
            </Link>
            <nav className="hidden items-center gap-0.5 md:flex">
              {links.map((link) => {
                const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-muted text-foreground ring-1 ring-border/50"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    )}
                  >
                    {link.label}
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

        {/* Collapsible Mobile Menu */}
        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out md:hidden",
            mobileOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="min-h-0 overflow-hidden border-t border-border/40 bg-background/95 backdrop-blur-xl">
            <div className="flex flex-col gap-0.5 px-4 py-3">
              {links.map((link) => {
                const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch
                    onClick={closeMobile}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-muted text-foreground ring-1 ring-border/50"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-5 sm:py-8">{children}</div>
    </div>
  );
}

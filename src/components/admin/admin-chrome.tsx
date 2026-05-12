import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

export function AdminChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
      <div className="border-b bg-background/70 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-8">
            <Link href="/admin" className="flex items-center gap-2">
              <div className="size-8 rounded-lg bg-primary/15 ring-1 ring-primary/25" />
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight">
                  FlowCore Digital
                </div>
                <div className="text-xs text-muted-foreground">Super Admin</div>
              </div>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              <Link
                href="/admin"
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                Organizations
              </Link>
              <Link
                href="/admin/leads"
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                All leads
              </Link>
              <Link
                href="/admin/organizations/new"
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                New organization
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-md border px-3 py-2 text-sm hover:bg-muted"
            >
              Client dashboard
            </Link>
            <UserButton />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 py-8">{children}</div>
    </div>
  );
}

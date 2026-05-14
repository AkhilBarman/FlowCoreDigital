import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { FlowCoreLogo } from "@/components/brand/flowcore-logo";

export function AdminChrome({ children }: { children: React.ReactNode }) {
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
              <Link
                href="/admin"
                prefetch
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted/80 hover:text-foreground"
              >
                Organizations
              </Link>
              <Link
                href="/admin/organizations/new"
                prefetch
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted/80 hover:text-foreground"
              >
                New organization
              </Link>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-8 ring-2 ring-border/60 shadow-sm sm:size-9",
                },
              }}
            />
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-5 sm:py-8">{children}</div>
    </div>
  );
}

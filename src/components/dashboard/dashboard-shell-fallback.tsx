import { Skeleton } from "@/components/ui/skeleton";

/** Shown while dashboard layout resolves auth + user sync (streaming shell). */
export function DashboardShellFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/25">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36 rounded-md" />
              <Skeleton className="h-3 w-24 rounded-md" />
            </div>
          </div>
          <div className="hidden gap-1 md:flex">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="size-9 shrink-0 rounded-full" />
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-5 sm:py-8">
        <div className="space-y-2">
          <Skeleton className="h-9 w-48 rounded-lg sm:h-10 sm:w-56" />
          <Skeleton className="h-4 w-full max-w-md rounded-md" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-28 w-full rounded-2xl sm:h-32"
              style={{ animationDelay: `${i * 40}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

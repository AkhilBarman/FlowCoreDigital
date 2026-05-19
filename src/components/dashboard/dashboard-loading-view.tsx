import { Skeleton } from "@/components/ui/skeleton";

export function DashboardLoadingView() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-8 sm:px-5">
      <div className="animate-in fade-in duration-200 space-y-3">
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
      <Skeleton className="h-40 w-full animate-in fade-in rounded-2xl duration-200 delay-200 sm:h-44" />
    </div>
  );
}

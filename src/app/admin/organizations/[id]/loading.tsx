import { Skeleton } from "@/components/ui/skeleton";

export default function AdminOrganizationLoading() {
  return (
    <div className="animate-in fade-in duration-200 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="h-4 w-full max-w-md rounded-md" />
        </div>
        <Skeleton className="h-10 w-56 shrink-0 rounded-lg" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="min-h-[220px] rounded-xl" />
        <Skeleton className="min-h-[220px] rounded-xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

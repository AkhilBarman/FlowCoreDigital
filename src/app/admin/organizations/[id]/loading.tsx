import { Skeleton } from "@/components/ui/skeleton";

export default function AdminOrganizationLoading() {
  return (
    <div className="animate-in fade-in space-y-8 duration-200">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40 rounded-md" />
        <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
        <Skeleton className="h-4 w-full max-w-md rounded-md" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="min-h-[220px] rounded-2xl" />
        <Skeleton className="min-h-[220px] rounded-2xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

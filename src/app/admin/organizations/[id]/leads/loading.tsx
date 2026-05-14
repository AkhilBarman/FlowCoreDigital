import { Skeleton } from "@/components/ui/skeleton";

export default function AdminOrganizationLeadsLoading() {
  return (
    <div className="animate-in fade-in duration-200 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-72 rounded-md" />
        <Skeleton className="h-9 w-96 max-w-full rounded-lg" />
        <Skeleton className="h-4 w-full max-w-lg rounded-md" />
      </div>
      <Skeleton className="h-[min(480px,55vh)] w-full rounded-xl" />
    </div>
  );
}

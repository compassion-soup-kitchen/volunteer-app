import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** The thread while it loads: shared by the page's Suspense and loading.tsx. */
export function MessagesSkeleton() {
  return (
    <Card className="h-[calc(100dvh-19rem)] min-h-96 gap-0 py-0 sm:h-[calc(100dvh-17rem)]">
      <div className="flex-1 space-y-4 px-4 py-5 sm:px-6">
        <Skeleton className="h-10 w-3/5 rounded-2xl" />
        <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
        <Skeleton className="h-10 w-2/5 rounded-2xl" />
      </div>
      <div className="border-t border-border px-4 py-3 sm:px-6">
        <Skeleton className="h-10 w-full" />
      </div>
    </Card>
  );
}

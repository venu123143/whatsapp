import { Skeleton } from "@/components/ui/skeleton";
import { UI_DEFAULTS } from "@/lib/constants/ui.constants";

interface ListSkeletonProps {
  rows?: number;
}

/** Avatar + two-line placeholder rows used by every list while it loads. */
export function ListSkeleton({ rows = UI_DEFAULTS.LIST_SKELETON_ROWS }: ListSkeletonProps) {
  return (
    <div className="divide-y divide-border/50" aria-busy="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-10" />
            </div>
            <Skeleton className="h-3 w-44" />
          </div>
        </div>
      ))}
    </div>
  );
}

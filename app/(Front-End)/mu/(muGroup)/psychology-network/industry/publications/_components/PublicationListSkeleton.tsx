import { Skeleton } from "@/components/ui/skeleton";

/** Loading rows shaped like PublicationCard: label and status, title, author, abstract, footer. */
export function PublicationListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3.5 sm:gap-4">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="w-full min-w-0 space-y-3.5 rounded-xl border border-borderColor/70 bg-white p-5 shadow-2xs sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3 w-40 rounded" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-5 w-2/3 rounded" />
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-4/5 rounded" />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-borderColor/50 pt-3.5">
            <Skeleton className="h-4 w-64 max-w-[60%] rounded" />
            <Skeleton className="h-4 w-28 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

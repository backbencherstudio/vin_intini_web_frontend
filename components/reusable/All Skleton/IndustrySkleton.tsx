import { Skeleton } from "@/components/ui/skeleton";

function IndustrySkleton() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 xl:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="flex h-[320px] w-full flex-col justify-between gap-3 rounded-[10px] border border-[#ECEFF3] bg-white p-0 pb-3"
        >
          <Skeleton className="h-45 w-full rounded-[10px]" />
          <div className="space-y-2 px-3">
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="h-3 w-1/2 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </div>
          <div className="flex justify-between px-10">
            <Skeleton className="h-4 w-12 rounded" />
            <Skeleton className="h-4 w-16 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default IndustrySkleton;

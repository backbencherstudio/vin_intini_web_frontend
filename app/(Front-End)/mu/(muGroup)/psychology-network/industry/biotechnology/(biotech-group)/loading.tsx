// Skeleton shown immediately while the biotechnology page hydrates.
const CardSkeleton = () => (
  <div className="flex h-[320px] w-full flex-col gap-3 rounded-[10px] border border-[#ECEFF3] bg-white pb-2 animate-pulse">
    <div className="h-45 w-full rounded-[10px] bg-[#F0F2F5]" />
    <div className="px-3 space-y-2">
      <div className="h-4 w-3/4 rounded bg-[#F0F2F5]" />
      <div className="h-3 w-1/2 rounded bg-[#F0F2F5]" />
    </div>
  </div>
);

export default function BiotechnologyLoading() {
  return (
    <div className="flex w-full flex-col py-6 min-w-0">
      <div className="grid w-full grid-cols-1 gap-4 xl:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <CardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}

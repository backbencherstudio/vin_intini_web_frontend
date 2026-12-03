// Skeleton for neuroscience biotechnology
const CardSkeleton = () => (
  <div className="flex h-[320px] w-full flex-col gap-3 rounded-[10px] border border-[#ECEFF3] bg-white p-4 animate-pulse">
    <div className="flex justify-between">
      <div className="h-5 w-24 rounded bg-[#F0F2F5]" />
      <div className="h-5 w-16 rounded-full bg-[#F0F2F5]" />
    </div>
    <div className="h-3 w-1/2 rounded bg-[#F0F2F5]" />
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

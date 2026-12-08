import { Skeleton } from "@/components/ui/skeleton";
import React from "react";

function LikeListSkleton() {
  return (
    <div className="px-5 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Skeleton className="w-11 h-11 shrink-0 bg-gray-200 rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-3.5 bg-gray-200 rounded w-36" />
          <Skeleton className="h-3 bg-gray-100 rounded w-48" />
        </div>
      </div>
      <Skeleton className="h-7 w-20 bg-gray-200 rounded-full shrink-0" />
    </div>
  );
}

export default LikeListSkleton;

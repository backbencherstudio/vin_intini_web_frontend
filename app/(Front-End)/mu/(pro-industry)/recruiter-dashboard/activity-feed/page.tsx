"use client";

import Pagination from "@/components/reusable/Pagination";
import { useGetRecruiterActivityFeedQuery } from "@/feature/slice/jobs/jobSlice";
import { AlertCircle, BellOff, RefreshCw } from "lucide-react";
import { useState } from "react";
import ActivityFeedItem, { type ActivityFeedEntry } from "../../_component/recruiter/ActivityFeedItem";

const PER_PAGE = 20;

/** The company's whole activity feed; the dashboard shows only the latest three. */
function Page() {
  const [page, setPage] = useState(1);
  const { data: response, isLoading, isFetching, isError, refetch } = useGetRecruiterActivityFeedQuery({
    page,
    per_page: PER_PAGE,
  });

  const items: ActivityFeedEntry[] = response?.data || [];
  const pagination = response?.pagination;

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-xl font-bold text-headerColor md:text-2xl">Activity Feed</h1>
        <p className="mt-1 text-sm text-descriptionColor">
          Applications to your jobs and updates from the Mind Unite team about your jobs and products.
        </p>
      </div>

      <div className="rounded-2xl border border-borderColor/80 bg-white p-5">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex animate-pulse gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/3 rounded bg-gray-200" />
                  <div className="h-3 w-2/3 rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="py-10 text-center">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
            <p className="text-sm font-semibold text-headerColor">Could not load the activity feed</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primaryColor px-4 py-2 text-sm font-medium text-white hover:bg-primaryColor/90"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <BellOff className="mx-auto mb-3 h-10 w-10 text-grayColor1" />
            <p className="text-sm font-semibold text-headerColor">No activity yet</p>
            <p className="mt-1 text-xs text-grayColor1">
              New applications and updates about your jobs will appear here.
            </p>
          </div>
        ) : (
          <div className={isFetching ? "opacity-60 transition-opacity" : ""}>
            {items.map((item) => (
              <ActivityFeedItem key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>

      {pagination && pagination.last_page > 1 && (
        <div className="mt-4">
          <Pagination
            page={pagination.current_page}
            pageSize={pagination.per_page}
            total={pagination.total}
            totalPages={pagination.last_page}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

export default Page;

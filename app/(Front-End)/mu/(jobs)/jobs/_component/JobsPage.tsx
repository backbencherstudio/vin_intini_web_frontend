"use client";

import { useGetUserAllJobsQuery } from "@/feature/slice/jobs/userJobSlice";
import { useCursorQuery } from "@/hooks/useCursorPagination";
import { useUrlQueryParams } from "@/hooks/useUrlQueryParams";
import { JobCard } from "./JobCard";
import { JobCardSkeleton } from "./JobCardSkeleton";
import { JobSearchBar } from "./JobSearchBar";

export default function JobsPage() {
  const limit = 10;
  const { params, updateParam } = useUrlQueryParams();
  const activeFilter = params?.employment_type || "all";
  const searchParam = params?.search || "";
  const queryLimit = params?.limit ? Number(params.limit) : limit;

  const {
    data: jobsResponse,
    combinedData: jobs,
    isInitialLoading,
    isFetchingMore,
    hasMore,
    lastElementRef,
    observerRef,
  } = useCursorQuery(useGetUserAllJobsQuery, params, {
    limit: queryLimit,
  });

  const jobsType =
    activeFilter === "all"
      ? "All Jobs"
      : activeFilter === "full_time"
        ? "Full-Time Jobs"
        : activeFilter === "part_time"
          ? "Part-Time Jobs"
          : activeFilter === "short_term"
            ? "Short-Term Jobs"
            : activeFilter === "internship"
              ? "Internships"
              : "Contract Jobs";

  return (
    <main className="w-full">
      <header className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-borderColor pb-3 min-h-[66px]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor leading-tight">
            {jobsResponse?.state?.name
              ? `${jobsResponse.state.name} - ${jobsType}`
              : `${jobsType}`}
          </h1>
          <p className="text-sm text-descriptionColor mt-1">
            {jobsResponse?.state?.name
              ? `Explore open ${activeFilter === "all" ? "positions" : jobsType.toLowerCase()} in ${jobsResponse.state.name} across the Mind Unite network.`
              : activeFilter === "all"
                ? "Explore open positions and career opportunities across the Mind Unite network."
                : `Browse available ${jobsType.toLowerCase()} across the Mind Unite network.`}
          </p>
        </div>
      </header>

      <JobSearchBar
        activeFilter={activeFilter}
        searchParam={searchParam}
        onFilterChange={(val) => updateParam("employment_type", val, "all")}
        onSearchChange={(val) => updateParam("search", val)}
      />

      {isInitialLoading ? (
        <div className="divide-y space-y-4 divide-gray-100">
          {Array.from({ length: 5 }).map((_, index) => (
            <JobCardSkeleton key={index} />
          ))}
        </div>
      ) : jobs?.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500">
          No jobs found matching your criteria.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {jobs?.map((job, index) => (
              <div
                key={job.id}
                ref={index === jobs.length - 1 ? lastElementRef : null}
              >
                <JobCard job={job} />
              </div>
            ))}
          </div>

          {/* Bottom loader while fetching more pages */}
          {isFetchingMore && (
            <div className="space-y-3 pt-1">
              <JobCardSkeleton />
            </div>
          )}

          {/* Sentinel observer element */}
          <div ref={observerRef} className="h-2 w-full pointer-events-none" />
        </div>
      )}
    </main>
  );
}

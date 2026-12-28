"use client";

import DynamicTable from "@/components/reusable/DynamicTable";
import { useGetJobsArchiveQuery } from "@/feature/slice/jobs/jobSlice";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import EmptyJobs from "./EmptyJobs";
import { buildJobListColumns, JOB_LIST_ROW_STYLE, JOB_LIST_TABLE_HEADER } from "./jobListColumns";
import { JobItem } from "./JobListCard";
import JoblistSkleton from "./JoblistSkleton";
import JobsListError from "./JobsListError";

export default function ArchiveJobList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const clearAllFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  const queryParams = useMemo(() => {
    const params: Record<string, any> = {};

    // Filter keys supported by API:
    const filterKeys = [
      "job_id",
      "search",
      "status",
      "network_type",
      "work_mode",
      "employment_offering",
      "employment_type",
      "state_id",
      "city_id",
      "current_page",
      "limit",
    ];

    filterKeys.forEach((key) => {
      const val = searchParams.get(key);
      if (val !== null && val !== undefined && val !== "") {
        if (key === "status") {
          if (val !== "all") {
            params.status = val === "active" ? "published" : val;
          }
        } else {
          params[key] = val;
        }
      }
    });

    return params;
  }, [searchParams]);

  const {
    data: responseData,
    isLoading,
    isError,
  } = useGetJobsArchiveQuery(queryParams);

  // Extract jobs array
  const rawJobs: JobItem[] = responseData?.data || [];
  const { current_page: page = 1, limit: pageSize = 10 } = responseData || {};

  const columns = buildJobListColumns();

  return (
    <div className="w-full pb-10">
      {isLoading ? (
        <JoblistSkleton />
      ) : isError ? (
        <JobsListError />
      ) : rawJobs.length === 0 ? (
        <EmptyJobs clearAllFilters={clearAllFilters} />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200/80 overflow-hidden">
          <DynamicTable
            columns={columns}
            data={rawJobs}
            header={JOB_LIST_TABLE_HEADER}
            rowStyle={JOB_LIST_ROW_STYLE}
            noDataMessage="No archived job positions found."
          />
        </div>
      )}
    </div>
  );
}

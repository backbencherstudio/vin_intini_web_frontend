"use client";

import DynamicTable from "@/components/reusable/DynamicTable";
import Pagination from "@/components/reusable/Pagination";
import { useGetJobsQuery } from "@/feature/slice/jobs/jobSlice";
import { AlertCircle, RefreshCw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import EmptyJobs from "./EmptyJobs";
import {
  buildJobListColumns,
  JOB_LIST_ROW_STYLE,
  JOB_LIST_TABLE_HEADER,
  JobListTableBar,
  JOB_LIST_MOBILE_CARD,
  JOB_LIST_FOOTER_CLASS,
} from "./jobListColumns";
import { JobItem } from "./JobListCard";

export default function AllJobList() {
  const defaultLimit = 10;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const clearAllFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  const currentPage = Number(searchParams.get("current_page")) || 1;
  const currentLimit = Number(searchParams.get("limit")) || defaultLimit;

  // Construct query parameters for the API from URL searchParams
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

    if (!params.current_page) {
      params.current_page = currentPage;
    }
    if (!params.limit) {
      params.limit = currentLimit;
    }

    return params;
  }, [searchParams, currentPage, currentLimit]);

  const {
    data: responseData,
    isLoading,
    isError,
    refetch,
  } = useGetJobsQuery(queryParams);

  const rawJobs: JobItem[] = responseData?.data || [];

  // Extract pagination details from API response
  const {
    total = 0,
    current_page: page = currentPage,
    limit: pageSize = currentLimit,
    last_page: totalPages = 1,
  } = responseData || {};

  const updateUrl = (updates: Record<string, string | number>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) =>
      params.set(key, String(val)),
    );
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const columns = buildJobListColumns({ page, pageSize });

  return (
    <div className="w-full pb-10">
      {isError ? (
        <div className="bg-white rounded-xl border border-red-100 p-8 text-center max-w-md mx-auto my-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-headerColor">
            Failed to load jobs
          </h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">
            An error occurred while fetching your job listings. Please check
            your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-lg bg-[#009dae] text-white text-sm font-medium hover:bg-[#008999] transition-colors inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      ) : !isLoading && rawJobs.length === 0 ? (
        <EmptyJobs clearAllFilters={clearAllFilters} />
      ) : (
        /* Dynamic Table and Pagination */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <JobListTableBar title="All jobs" />
            <DynamicTable
              mobileCard={JOB_LIST_MOBILE_CARD}
              columns={columns}
              data={rawJobs}
              // The same table, in grey, while the list loads.
              loading={isLoading}
              header={JOB_LIST_TABLE_HEADER}
              rowStyle={JOB_LIST_ROW_STYLE}
              noDataMessage="No job positions found."
            />

            {!isLoading && total > 0 && (
              <div className={JOB_LIST_FOOTER_CLASS}>
                <Pagination
                  itemName="job"
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  totalPages={totalPages}
                  onPageChange={(p) => updateUrl({ current_page: p })}
                  showPageSize
                  onPageSizeChange={(limit) =>
                    updateUrl({ limit, current_page: 1 })
                  }
                  pageSizeOptions={[10, 20, 30, 50]}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

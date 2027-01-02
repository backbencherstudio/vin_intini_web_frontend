"use client";

import Search from "@/components/reusable/Search";
import { useGetIndustryJobPostQuery } from "@/feature/slice/jobs/industrySlice";
import { Briefcase, X } from "lucide-react";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect } from "react";
import SaveJobcard from "../../../(jobs)/jobs/_component/SaveJobcard";
import { SaveJobcardSkeleton } from "../../../(jobs)/jobs/_component/SaveJobcardSkeleton";
import SaveJobsNotFound from "../../../(jobs)/jobs/_component/SaveJobsNotFound";
import {
  PRODUCT_PAGE_SIZES,
  ProductPager,
  useProductPaging,
} from "../../../(muGroup)/psychology-network/industry/_components/ProductPager";
import FilterSelect, { type FilterOption } from "../_components/FilterSelect";

const NETWORK_LABELS: Record<string, string> = {
  psychology: "Psychology",
  neuroscience: "Neuroscience",
};

/** The filter keys kept in the URL. */
const FILTER_KEYS = ["network", "type", "mode"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

/**
 * A company's open jobs, with search, network / job type / workplace filters and
 * numbered pages, the same toolbar as the Products and Publications tabs. Everything
 * is kept in the URL, so Back from a job returns to the same filtered page.
 */
function Page() {
  const params = useParams();
  const industryId = params.id;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = (searchParams.get("search") || "").trim();
  const network = searchParams.get("network") || "";
  const type = searchParams.get("type") || "";
  const mode = searchParams.get("mode") || "";

  // A new search or filter starts again at page 1. Sizes of 12 fill the
  // three-column grid evenly.
  const paging = useProductPaging(
    [search, network, type, mode].join("|"),
    PRODUCT_PAGE_SIZES,
  );
  const { page, perPage, clampTo } = paging;

  // currentData is empty while another page loads (skeleton instead of the
  // previous page); data keeps the filter choices on screen meanwhile.
  const { data, currentData, isFetching, isError } = useGetIndustryJobPostQuery(
    {
      industryId,
      page,
      per_page: perPage,
      search,
      network_type: network,
      employment_type: type,
      work_mode: mode,
    },
  );

  const jobs = currentData?.data || [];
  const pagination = currentData?.pagination;
  const lastPage = pagination?.last_page ?? 1;

  useEffect(() => {
    if (currentData) clampTo(lastPage);
  }, [currentData, lastPage, clampTo]);

  const filters = data?.filters;
  const networkOptions: FilterOption[] = (filters?.networks || []).map(
    (value: string) => ({ value, label: NETWORK_LABELS[value] || value }),
  );
  const typeOptions: FilterOption[] = filters?.employment_types || [];
  const modeOptions: FilterOption[] = filters?.work_modes || [];

  const hasFilters = Boolean(search || network || type || mode);

  const replaceQuery = (next: URLSearchParams) => {
    next.delete("page");
    const query = next.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  const setFilter = (key: FilterKey, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    replaceQuery(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams.toString());
    [...FILTER_KEYS, "search"].forEach((k) => next.delete(k));
    replaceQuery(next);
  };

  // A company without any open jobs gets the empty message alone, no filters.
  const companyHasJobs = (filters?.networks?.length ?? 0) > 0 || hasFilters;

  return (
    <div className="mt-4">
      {companyHasJobs && (
        // One row on a laptop, search above the filters on smaller screens.
        <div className="mb-6 flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="min-w-0 lg:flex-[1.3]">
            <Search placeHolder="Search jobs" />
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 lg:flex-3">
            <FilterSelect
              label="All networks"
              value={network}
              options={networkOptions}
              onChange={(v) => setFilter("network", v)}
            />
            <FilterSelect
              label="All job types"
              value={type}
              options={typeOptions}
              onChange={(v) => setFilter("type", v)}
            />
            <FilterSelect
              label="All workplaces"
              value={mode}
              options={modeOptions}
              onChange={(v) => setFilter("mode", v)}
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              aria-label="Clear filters"
              title="Clear filters"
              className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-md border border-borderColor bg-white px-3 text-sm font-medium text-primaryColor transition-colors hover:bg-primaryColor/5 lg:w-10 lg:self-auto lg:px-0"
            >
              <X className="size-4" />
              <span className="lg:hidden">Clear filters</span>
            </button>
          )}
        </div>
      )}

      {!currentData && isFetching ? (
        <SaveJobcardSkeleton />
      ) : isError ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center text-gray-500">
          Failed to load jobs. Please try again later.
        </div>
      ) : jobs.length === 0 ? (
        hasFilters ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-50 text-gray-400">
              <Briefcase className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-headerColor">
              No matching jobs
            </h3>
            <p className="mt-1 text-sm text-grayColor1">
              {search
                ? `No jobs found matching "${search}". Try another search or clear the filters.`
                : "No jobs match these filters. Try another choice or clear the filters."}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-block cursor-pointer rounded-full bg-primaryColor px-6 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <SaveJobsNotFound company />
        )
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((item: any, index: number) => (
              <SaveJobcard key={item?.id || index} job={item} isApply={true} />
            ))}
          </div>
          <div className="mt-6">
            <ProductPager
              page={page}
              perPage={perPage}
              total={pagination?.total ?? jobs.length}
              lastPage={lastPage}
              from={pagination?.from}
              to={pagination?.to}
              onPageChange={paging.setPage}
              onPerPageChange={paging.setPerPage}
              sizes={PRODUCT_PAGE_SIZES}
              noun="job"
            />
          </div>
        </>
      )}
    </div>
  );
}

export default Page;

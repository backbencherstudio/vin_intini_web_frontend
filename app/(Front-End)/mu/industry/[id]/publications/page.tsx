"use client";

import Search from "@/components/reusable/Search";
import { useGetIndustryPublicationPostQuery } from "@/feature/slice/jobs/industrySlice";
import { getPublicationStatusLabel } from "@/lib/publicationStatus";
import { PublicationDataType } from "@/lib/type";
import { BookOpen, X } from "lucide-react";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect } from "react";
import FilterSelect, { type FilterOption } from "../_components/FilterSelect";
import {
  LIST_PAGE_SIZES,
  ProductPager,
  useProductPaging,
} from "../../../(muGroup)/psychology-network/industry/_components/ProductPager";
import { PublicationListSkeleton } from "../../../(muGroup)/psychology-network/industry/publications/_components/PublicationListSkeleton";
import { PublicationsList } from "../../../(muGroup)/psychology-network/industry/publications/_components/PublicationsList";

const NETWORK_LABELS: Record<string, string> = {
  psychology: "Psychology",
  neuroscience: "Neuroscience",
};

/** The filter keys kept in the URL. */
const FILTER_KEYS = ["network", "category", "status"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

/**
 * A company's live publications, in the same cards as the network Publications pages,
 * with search, network / category / status filters and numbered pages. Everything is
 * kept in the URL, so Back from a publication returns to the same filtered page.
 */
function Page() {
  const params = useParams();
  const industryId = params.id;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = (searchParams.get("search") || "").trim();
  const network = searchParams.get("network") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";

  // A new search or filter starts again at page 1.
  const paging = useProductPaging(
    [search, network, category, status].join("|"),
    LIST_PAGE_SIZES,
  );
  const { page, perPage, clampTo } = paging;

  // currentData is empty while another page loads (skeleton instead of the
  // previous page); data keeps the filter choices on screen meanwhile.
  const { data, currentData, isFetching, isError } =
    useGetIndustryPublicationPostQuery({
      industryId,
      page,
      per_page: perPage,
      search,
      network_type: network,
      publication_type: category,
      status,
    });

  const publications: PublicationDataType[] = currentData?.data || [];
  const pagination = currentData?.pagination;
  const lastPage = pagination?.last_page ?? 1;

  useEffect(() => {
    if (currentData) clampTo(lastPage);
  }, [currentData, lastPage, clampTo]);

  const filters = data?.filters;
  const networkOptions: FilterOption[] = (filters?.networks || []).map(
    (value: string) => ({ value, label: NETWORK_LABELS[value] || value }),
  );
  const categoryOptions: FilterOption[] = filters?.types || [];
  const statusOptions: FilterOption[] = (filters?.statuses || []).map(
    (value: string) => ({ value, label: getPublicationStatusLabel(value) }),
  );

  const hasFilters = Boolean(search || network || category || status);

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

  // A company without any publications gets the empty message alone, no filters.
  const companyHasPublications =
    (filters?.types?.length ?? 0) > 0 || hasFilters;

  return (
    <div className="mt-4">
      {companyHasPublications && (
        // Same toolbar as the Products tab: one row on a laptop, search above
        // the filters on smaller screens.
        <div className="mb-6 flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="min-w-0 lg:flex-[1.3]">
            <Search placeHolder="Search publications" />
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 lg:flex-3">
            <FilterSelect
              label="All networks"
              value={network}
              options={networkOptions}
              onChange={(v) => setFilter("network", v)}
            />
            <FilterSelect
              label="All categories"
              value={category}
              options={categoryOptions}
              onChange={(v) => setFilter("category", v)}
            />
            <FilterSelect
              label="All statuses"
              value={status}
              options={statusOptions}
              onChange={(v) => setFilter("status", v)}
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
        <PublicationListSkeleton rows={3} />
      ) : isError ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center text-gray-500">
          Failed to load publications. Please try again later.
        </div>
      ) : publications.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-50 text-gray-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-headerColor">
            {hasFilters ? "No matching publications" : "No publications yet"}
          </h3>
          <p className="mt-1 text-sm text-grayColor1">
            {hasFilters
              ? search
                ? `No publications found matching "${search}". Try another search or clear the filters.`
                : "No publications match these filters. Try another choice or clear the filters."
              : "This company hasn't shared any publications yet. Check back later."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-block cursor-pointer rounded-full bg-primaryColor px-6 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <PublicationsList publications={publications} />
          <div className="mt-6">
            <ProductPager
              page={page}
              perPage={perPage}
              total={pagination?.total ?? publications.length}
              lastPage={lastPage}
              from={pagination?.from}
              to={pagination?.to}
              onPageChange={paging.setPage}
              onPerPageChange={paging.setPerPage}
              sizes={LIST_PAGE_SIZES}
              noun="publication"
            />
          </div>
        </>
      )}
    </div>
  );
}

export default Page;

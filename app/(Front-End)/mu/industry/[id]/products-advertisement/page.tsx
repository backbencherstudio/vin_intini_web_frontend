"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import Search from "@/components/reusable/Search";
import { useGetIndustryProductPostQuery } from "@/feature/slice/jobs/industrySlice";
import { PackageOpen, X } from "lucide-react";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect } from "react";
import FilterSelect, { type FilterOption } from "../_components/FilterSelect";
import { EquipmentCard } from "../../../(muGroup)/psychology-network/industry/biotechnology/_components/EquipmentCard";
import {
  ProductPager,
  useProductPaging,
} from "../../../(muGroup)/psychology-network/industry/_components/ProductPager";

type SectionChoice = {
  id: number;
  name: string;
  industry_type: string;
  networks: string[];
};
type CategoryChoice = { id: number; name: string; section_id: number };
type Option = FilterOption;

const NETWORKS: Option[] = [
  { value: "psychology", label: "Psychology" },
  { value: "neuroscience", label: "Neuroscience" },
];

const TYPE_LABELS: Record<string, string> = {
  biotechnology: "Biotechnology",
  psychotropics: "Psychotropics",
};

/** The filter keys kept in the URL, in the order they depend on each other. */
const FILTER_KEYS = ["network", "type", "section", "category"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

/**
 * A company's products: search, network / type / section / category filters and
 * numbered pages. Everything is kept in the URL, so Back from a product returns to
 * the same filtered page.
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
  const section = searchParams.get("section") || "";
  const category = searchParams.get("category") || "";

  // A new search or filter starts again at page 1.
  const paging = useProductPaging(
    [search, network, type, section, category].join("|"),
  );
  const { page, perPage, clampTo } = paging;

  // currentData is empty while another page loads (skeleton instead of the
  // previous page); data keeps the filter choices on screen meanwhile.
  const { data, currentData, isFetching, isError } =
    useGetIndustryProductPostQuery({
      industryId,
      page,
      per_page: perPage,
      search,
      network_type: network,
      industry_type: type,
      section_id: section,
      category_id: category,
    });

  const products: any[] = currentData?.data || [];
  const pagination = currentData?.pagination;
  const lastPage = pagination?.last_page ?? 1;

  useEffect(() => {
    if (currentData) clampTo(lastPage);
  }, [currentData, lastPage, clampTo]);

  const sections: SectionChoice[] = data?.filters?.sections || [];
  const categories: CategoryChoice[] = data?.filters?.categories || [];

  const typeOptions: Option[] = Array.from(
    new Set(
      sections
        .filter((s) => !network || s.networks.includes(network))
        .map((s) => s.industry_type),
    ),
  ).map((value) => ({ value, label: TYPE_LABELS[value] || value }));

  const sectionOptions: Option[] = sections
    .filter((s) => !network || s.networks.includes(network))
    .filter((s) => !type || s.industry_type === type)
    // Both networks have sections with the same name, so name the network
    // until one is chosen (shared sections belong to both and need no label).
    .map((s) => ({
      value: String(s.id),
      label:
        !network && s.networks.length === 1
          ? `${s.name} (${s.networks[0][0].toUpperCase()}${s.networks[0].slice(1)})`
          : s.name,
    }));

  const categoryOptions: Option[] = categories
    .filter((c) => section && String(c.section_id) === section)
    .map((c) => ({ value: String(c.id), label: c.name }));

  const hasFilters = Boolean(search || network || type || section || category);

  /** Sets one filter; the filters that depend on it are cleared, and paging restarts. */
  const setFilter = (key: FilterKey, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    FILTER_KEYS.slice(FILTER_KEYS.indexOf(key)).forEach((k) => next.delete(k));
    if (value) next.set(key, value);
    next.delete("page");
    const query = next.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams.toString());
    [...FILTER_KEYS, "search", "page"].forEach((k) => next.delete(k));
    const query = next.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  // A company without any products gets the empty message alone, no filters.
  const companyHasProducts = sections.length > 0 || hasFilters;

  return (
    <div className="mt-4">
      {companyHasProducts && (
        // One row on a laptop: search, then the four filters in equal columns
        // (the row keeps its shape whatever is selected). Smaller screens stack
        // the search above the filters.
        <div className="mb-6 flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="min-w-0 lg:flex-[1.3]">
            <Search placeHolder="Search products" />
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-4 lg:flex-4">
            <FilterSelect
              label="All networks"
              value={network}
              options={NETWORKS}
              onChange={(v) => setFilter("network", v)}
            />
            <FilterSelect
              label="All types"
              value={type}
              options={typeOptions}
              onChange={(v) => setFilter("type", v)}
            />
            <FilterSelect
              label="All sections"
              value={section}
              options={sectionOptions}
              onChange={(v) => setFilter("section", v)}
            />
            <FilterSelect
              label="All categories"
              value={category}
              options={categoryOptions}
              onChange={(v) => setFilter("category", v)}
              disabledHint={section ? undefined : "Choose a section first"}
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
        <IndustrySkleton />
      ) : isError ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center text-gray-500">
          Failed to load products. Please try again later.
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-50 text-gray-400">
            <PackageOpen className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-headerColor">
            {hasFilters ? "No matching products" : "No products yet"}
          </h3>
          <p className="mt-1 text-sm text-grayColor1">
            {hasFilters
              ? search
                ? `No products found matching "${search}". Try another search or clear the filters.`
                : "No products match these filters. Try another choice or clear the filters."
              : "This company hasn't listed any products yet. Check back later."}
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
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <EquipmentCard
                key={product.id || product.product_id}
                card={product}
                priority={index < 2}
              />
            ))}
          </div>

          <div className="mt-6">
            <ProductPager
              page={page}
              perPage={perPage}
              total={pagination?.total ?? products.length}
              lastPage={lastPage}
              from={pagination?.from}
              to={pagination?.to}
              onPageChange={paging.setPage}
              onPerPageChange={paging.setPerPage}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default Page;

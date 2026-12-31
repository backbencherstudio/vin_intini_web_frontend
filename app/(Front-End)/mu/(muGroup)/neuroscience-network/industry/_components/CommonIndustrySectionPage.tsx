"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import CustomBackButton from "@/components/reusable/CustomBackButton";
import Search from "@/components/reusable/Search";
import { useGetProductFeedQuery } from "@/feature/slice/biotechnologySlice";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect } from "react";
import {
  ProductPager,
  useProductPaging,
} from "../../../psychology-network/industry/_components/ProductPager";
import { EquipmentCard } from "../../../psychology-network/industry/biotechnology/_components/EquipmentCard";
import { FilterTabs } from "../../../psychology-network/industry/biotechnology/_components/FilterTabs";

interface CommonIndustrySectionPageProps {
  network_type?: string;
  industry_type?: string;
  section_id?: string | number;
}

export default function CommonIndustrySectionPage({
  network_type = "neuroscience",
  industry_type = "biotechnology",
  section_id,
}: CommonIndustrySectionPageProps) {
  const params = useParams();
  const effectiveSectionId = section_id ?? params?.sectionId;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The open category tab lives in the URL (?category=), so "View All" from a
  // category tab on the Categories View opens here on the same tab.
  const categoryParam = Number(searchParams.get("category"));
  const activeCategoryId: number | "all" =
    categoryParam > 0 ? categoryParam : "all";

  const search = (searchParams.get("search") || "").trim();

  // A new category tab or search starts again at page 1.
  const paging = useProductPaging(`${activeCategoryId}|${search}`);
  const { page, perPage, clampTo } = paging;

  const queryParams = {
    per_page: perPage,
    page,
    section_id: Number(effectiveSectionId) || undefined,
    industry_type,
    network_type,
    ...(activeCategoryId !== "all" ? { category_id: activeCategoryId } : {}),
    ...(search ? { search } : {}),
  };

  // currentData is empty while another page loads (skeleton instead of the
  // previous page); data keeps the section name and tabs on screen meanwhile.
  const { data, currentData, isFetching } =
    useGetProductFeedQuery(queryParams);
  const products: any[] = currentData?.data || [];
  const pagination = currentData?.pagination;
  const lastPage = pagination?.last_page ?? 1;

  useEffect(() => {
    if (currentData) clampTo(lastPage);
  }, [currentData, lastPage, clampTo]);

  const handleFilterChange = (id: number | "all") => {
    const params = new URLSearchParams(searchParams.toString());
    if (id === "all") params.delete("category");
    else params.set("category", String(id));
    params.delete("page");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  return (
    <div className="flex w-full flex-1 flex-col min-w-0">
      <div className="flex w-full flex-col gap-6 pb-6 min-w-0">
        <div className="flex w-full flex-col gap-1">
          <div className="flex items-center gap-3">
            <CustomBackButton />
            <span className="text-xs font-semibold uppercase tracking-wider text-primaryColor">
              {data?.network_type || network_type} network
            </span>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl md:text-3xl font-semibold text-[#1D1F2C]">
              {data?.section_name}
            </h1>
            <div className="w-full shrink-0 sm:w-72 md:w-80">
              <Search placeHolder="search by product name or id" />
            </div>
          </div>
        </div>

        <div className="w-full">
          <FilterTabs
            activeCategoryId={activeCategoryId}
            onFilterChange={handleFilterChange}
            industryData={data?.categories || []}
          />
        </div>

        {!currentData && isFetching ? (
          <IndustrySkleton />
        ) : products.length > 0 ? (
          <>
            <div className="grid w-full grid-cols-1 gap-4 xl:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {products.map((item, index) => (
                <EquipmentCard key={item.id} card={item} priority={index < 2} />
              ))}
            </div>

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
          </>
        ) : (
          <div className="flex w-full justify-center py-16">
            <p className="text-liteDescriptionColor text-base">
              {search
                ? `No products found matching "${search}".`
                : "No products found."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

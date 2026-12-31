"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import {
  useGetBiotechnologyQuery,
  useGetProductFeedQuery,
} from "@/feature/slice/biotechnologySlice";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { EquipmentCard } from "../biotechnology/_components/EquipmentCard";
import { EquipmentGrid } from "../biotechnology/_components/EquipmentGrid";
import { ProductPager, useProductPaging } from "./ProductPager";

interface ViewBaseProps {
  networkType: "psychology" | "neuroscience";
  industryType: "biotechnology" | "psychotropics";
}

interface CategoriesViewProps extends ViewBaseProps {
  basePath: string;
}

interface AllProductsViewProps extends ViewBaseProps {
  /** No longer shown (pages replaced the endless list); kept so callers need not change. */
  loadingMoreLabel?: string;
}

export function IndustryCategoriesView({
  networkType,
  industryType,
  basePath,
}: CategoriesViewProps) {
  const searchParams = useSearchParams();
  const search = searchParams.get("search") || "";

  const queryParams = useMemo(
    () => ({
      network_type: networkType,
      industry_type: industryType,
      view: "overview",
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [networkType, industryType, search],
  );

  const { data, isLoading } = useGetBiotechnologyQuery(queryParams);
  const raw = data?.data;
  const sections = Array.isArray(raw) ? raw : raw?.sections || [];

  return (
    <div className="flex w-full flex-col min-w-0">
      <div className="flex w-full flex-1 flex-col min-w-0">
        <div className="flex w-full flex-col gap-10 pt-1 pb-6 min-w-0">
          {isLoading ? (
            <IndustrySkleton />
          ) : sections.length > 0 ? (
            sections.map((section: any) => {
              const sectionId = section?.section_id || section?.id;
              const sectionName =
                section?.section_name || section?.name || "Section Title";
              const categories =
                section?.categories || section?.industry_category || [];
              const products = section?.products || [];

              return (
                <div
                  className="flex w-full flex-col gap-6 min-w-0"
                  key={sectionId}
                >
                  <h3 className="text-base font-semibold leading-[150%] tracking-[0.08px] text-[#1D1F2C]">
                    {sectionName}
                  </h3>
                  <EquipmentGrid
                    industryData={categories}
                    initialProducts={products}
                    hasMore={!!section?.has_more}
                    sectionId={sectionId}
                    networkType={networkType}
                    industryType={industryType}
                    viewAllHref={`${basePath}/${sectionId}`}
                  />
                </div>
              );
            })
          ) : (
            <div className="flex w-full justify-center py-16">
              <p className="text-liteDescriptionColor text-base">
                {search
                  ? `No products found matching "${search}".`
                  : "No sections available."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function IndustryAllProductsView({
  networkType,
  industryType,
}: AllProductsViewProps) {
  const searchParams = useSearchParams();
  const search = searchParams.get("search") || "";
  const paging = useProductPaging(search.trim());
  const { page, perPage, clampTo } = paging;

  const queryParams = useMemo(
    () => ({
      network_type: networkType,
      industry_type: industryType,
      view: "all",
      per_page: perPage,
      page,
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [networkType, industryType, search, perPage, page],
  );

  // currentData is empty while another page loads, so the skeleton shows
  // instead of the previous page's products.
  const { currentData, isFetching } = useGetProductFeedQuery(queryParams);
  const products: any[] = currentData?.data || [];
  const pagination = currentData?.pagination;
  const lastPage = pagination?.last_page ?? 1;

  useEffect(() => {
    if (currentData) clampTo(lastPage);
  }, [currentData, lastPage, clampTo]);

  return (
    <div className="flex w-full flex-col min-w-0">
      <div className="flex w-full flex-1 flex-col min-w-0">
        <div className="flex w-full flex-col gap-6 pt-1 pb-6 min-w-0">
          {!currentData && isFetching ? (
            <IndustrySkleton />
          ) : products.length > 0 ? (
            <>
              <div className="grid w-full grid-cols-1 gap-4 xl:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {products.map((item, index) => (
                  <EquipmentCard
                    key={item.id}
                    card={item}
                    priority={index < 2}
                  />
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
    </div>
  );
}

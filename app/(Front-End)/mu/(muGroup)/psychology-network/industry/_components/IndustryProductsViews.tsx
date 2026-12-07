"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import {
  useGetBiotechnologyQuery,
  useGetProductFeedQuery,
} from "@/feature/slice/biotechnologySlice";
import { useCursorQuery } from "@/hooks/useCursorPagination";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { EquipmentCard } from "../biotechnology/_components/EquipmentCard";
import { EquipmentGrid } from "../biotechnology/_components/EquipmentGrid";

interface ViewBaseProps {
  networkType: "psychology" | "neuroscience";
  industryType: "biotechnology" | "psychotropics";
}

interface CategoriesViewProps extends ViewBaseProps {
  basePath: string;
}

interface AllProductsViewProps extends ViewBaseProps {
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
        <div className="flex w-full flex-col gap-10 py-6 min-w-0">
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
                    sectionId={sectionId}
                  />
                  {section?.has_more && (
                    <div className="flex w-full items-center justify-center pt-2">
                      <Link
                        href={`${basePath}/${sectionId}`}
                        className="text-whiteColor px-4 py-2 rounded-sm bg-primaryColor hover:shadow-md"
                      >
                        View All
                      </Link>
                    </div>
                  )}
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
  loadingMoreLabel = "Loading more products...",
}: AllProductsViewProps) {
  const searchParams = useSearchParams();
  const search = searchParams.get("search") || "";

  const queryParams = useMemo(
    () => ({
      network_type: networkType,
      industry_type: industryType,
      view: "all",
      per_page: 12,
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [networkType, industryType, search],
  );

  const {
    items: products,
    isInitialLoading,
    isFetchingMore,
    observerRef,
  } = useCursorQuery<any>(useGetProductFeedQuery, queryParams, {
    getItemId: (item) => item.id,
  });

  return (
    <div className="flex w-full flex-col min-w-0">
      <div className="flex w-full flex-1 flex-col min-w-0">
        <div className="flex w-full flex-col gap-6 py-6 min-w-0">
          {isInitialLoading ? (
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

              {isFetchingMore && (
                <div className="py-4 text-center text-sm text-[#78797E]">
                  {loadingMoreLabel}
                </div>
              )}

              <div ref={observerRef} className="h-1" />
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

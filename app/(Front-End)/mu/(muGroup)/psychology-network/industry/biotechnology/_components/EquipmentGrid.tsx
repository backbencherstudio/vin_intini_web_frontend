"use client";

import { useState } from "react";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import { useGetProductFeedQuery } from "@/feature/slice/biotechnologySlice";
import { IndustryCategoryType } from "@/lib/type";
import Link from "next/link";
import { EquipmentCard } from "./EquipmentCard";
import { FilterTabs } from "./FilterTabs";

/** Products shown per section on the Categories View, as the overview API sends them. */
const SECTION_PREVIEW_SIZE = 6;

interface EquipmentGridProps {
  industryData?: IndustryCategoryType[] | any[];
  initialProducts?: any[];
  /** Whether the section has more products than the overview sent. */
  hasMore?: boolean;
  emptyMessage?: string;
  sectionId?: number | string;
  networkType?: string;
  industryType?: string;
  /** Section "View All" page; the open category tab is passed on as ?category=. */
  viewAllHref?: string;
}

export const EquipmentGrid = ({
  industryData = [],
  initialProducts = [],
  hasMore = false,
  sectionId,
  networkType,
  industryType,
  viewAllHref,
  emptyMessage = "No items found in this category",
}: EquipmentGridProps) => {
  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
    "all",
  );
  const isAll = activeCategoryId === "all";

  // "All" uses the products the overview already sent. A category tab asks the
  // server for that category's own first products: filtering the six "All"
  // products in the browser would leave most of the category out.
  const { currentData, isFetching } = useGetProductFeedQuery(
    {
      network_type: networkType,
      industry_type: industryType,
      section_id: Number(sectionId) || undefined,
      category_id: isAll ? undefined : activeCategoryId,
      per_page: SECTION_PREVIEW_SIZE,
      page: 1,
    },
    { skip: isAll || !sectionId },
  );

  const items: any[] = isAll
    ? initialProducts.slice(0, SECTION_PREVIEW_SIZE)
    : currentData?.data || [];
  const loading = !isAll && !currentData && isFetching;
  const showViewAll = isAll
    ? hasMore
    : (currentData?.pagination?.total ?? 0) > SECTION_PREVIEW_SIZE;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="w-full">
        <FilterTabs
          activeCategoryId={activeCategoryId}
          onFilterChange={setActiveCategoryId}
          industryData={industryData}
        />
      </div>

      {loading ? (
        <IndustrySkleton />
      ) : items.length > 0 ? (
        <div className="grid w-full grid-cols-1 gap-4 xl:gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <EquipmentCard key={item.id} card={item} priority={index < 2} />
          ))}
        </div>
      ) : (
        <div className="flex w-full justify-center py-12">
          <p className="text-liteDescriptionColor text-base">{emptyMessage}</p>
        </div>
      )}

      {showViewAll && viewAllHref && (
        <div className="flex w-full items-center justify-center pt-2">
          <Link
            href={isAll ? viewAllHref : `${viewAllHref}?category=${activeCategoryId}`}
            className="text-whiteColor px-4 py-2 rounded-sm bg-primaryColor hover:shadow-md"
          >
            View All
          </Link>
        </div>
      )}
    </div>
  );
};

"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import { useGetPublicationsOneQuery } from "@/feature/slice/biotechnologySlice";
import { useGetNeurosciencePublicationsOneQuery } from "@/feature/slice/neuroscienceSlice";
import { useCursorQuery } from "@/hooks/useCursorPagination";
import {
  PUBLICATION_FILTER_CATEGORY_OPTIONS,
  PUBLICATION_FOCUS_OPTIONS,
} from "@/lib/publicationStatus";
import { PublicationDataType } from "@/lib/type";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { PublicationsList } from "./PublicationsList";

export default function PublicationSectionPart() {
  const pathName = usePathname();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedFocus, setSelectedFocus] = useState("");

  const queryHook =
    pathName === "/mu/neuroscience-network/industry/publications"
      ? useGetNeurosciencePublicationsOneQuery
      : useGetPublicationsOneQuery;

  const queryParams = useMemo(
    () => ({
      query: "publications",
      per_page: 20,
      ...(selectedCategory ? { publication_type: selectedCategory } : {}),
      ...(selectedFocus ? { publication_focus: selectedFocus } : {}),
    }),
    [selectedCategory, selectedFocus],
  );

  const {
    items: publications,
    isInitialLoading,
    isFetchingMore,
    observerRef,
  } = useCursorQuery<PublicationDataType>(queryHook, queryParams, {
    getItemId: (publication) => publication.id,
  });

  const categoryOptions = useMemo(
    () =>
      PUBLICATION_FILTER_CATEGORY_OPTIONS.filter((opt) => opt.value !== "all"),
    [],
  );

  return (
    <div className="flex w-full flex-col min-w-0">
      {/* Category & Focus Filters */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="w-full sm:w-72 min-w-0">
          <SelecteInputField
            value={selectedCategory}
            onChange={setSelectedCategory}
            placeholder="All Categories"
            clearLabel="All Categories"
            options={categoryOptions}
            className="h-10! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
          />
        </div>
        <div className="w-full sm:w-64 min-w-0">
          <SelecteInputField
            value={selectedFocus}
            onChange={setSelectedFocus}
            placeholder="All Focus Areas"
            clearLabel="All Focus Areas"
            options={PUBLICATION_FOCUS_OPTIONS}
            className="h-10! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
          />
        </div>
        {(selectedCategory || selectedFocus) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("");
              setSelectedFocus("");
            }}
            className="text-xs font-semibold text-primaryColor hover:underline self-start sm:self-center cursor-pointer px-1"
          >
            Reset filters
          </button>
        )}
      </div>

      <div className="flex w-full flex-col items-stretch gap-6 sm:gap-8 pt-1 sm:pt-2 min-w-0">
        {isInitialLoading ? (
          <IndustrySkleton />
        ) : (
          <>
            <PublicationsList
              publications={publications}
              emptyMessage={
                selectedCategory || selectedFocus
                  ? "No publications found matching the selected filters."
                  : undefined
              }
            />
            {isFetchingMore && (
              <div className="py-4 text-center text-sm text-descriptionColor">
                Loading more publications...
              </div>
            )}
            <div ref={observerRef} className="h-1" />
          </>
        )}
      </div>
    </div>
  );
}

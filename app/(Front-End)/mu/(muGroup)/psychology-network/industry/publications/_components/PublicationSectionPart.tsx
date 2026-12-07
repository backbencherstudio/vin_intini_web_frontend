"use client";

import IndustrySkleton from "@/components/reusable/All Skleton/IndustrySkleton";
import MultiSelectInputField from "@/components/reusable/InputFiled/MultiSelectInputField";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import { useGetPublicationsOneQuery } from "@/feature/slice/biotechnologySlice";
import { useGetNeurosciencePublicationsOneQuery } from "@/feature/slice/neuroscienceSlice";
import { useCursorQuery } from "@/hooks/useCursorPagination";
import {
  PUBLICATION_FILTER_CATEGORY_OPTIONS,
  PUBLICATION_FOCUS_OPTIONS,
} from "@/lib/publicationStatus";
import { PublicationDataType } from "@/lib/type";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { PublicationsList } from "./PublicationsList";

export default function PublicationSectionPart() {
  const pathName = usePathname();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedFocuses, setSelectedFocuses] = useState<string[]>([]);

  const queryHook =
    pathName === "/mu/neuroscience-network/industry/publications"
      ? useGetNeurosciencePublicationsOneQuery
      : useGetPublicationsOneQuery;

  const focusFilterValue = useMemo(
    () => (selectedFocuses.length > 0 ? selectedFocuses.join(",") : ""),
    [selectedFocuses],
  );

  const queryParams = useMemo(
    () => ({
      query: "publications",
      per_page: 20,
      ...(selectedCategory ? { publication_type: selectedCategory } : {}),
      ...(focusFilterValue ? { publication_focus: focusFilterValue } : {}),
    }),
    [selectedCategory, focusFilterValue],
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
      {/* Category & Multi-Select Focus Filters */}
      <div className="mb-4 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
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
          <div className="w-full sm:w-72 min-w-0">
            <MultiSelectInputField
              value={selectedFocuses}
              onChange={setSelectedFocuses}
              placeholder="All Focus Areas"
              options={PUBLICATION_FOCUS_OPTIONS}
              showChips={false}
              className="h-10 rounded-lg border-borderColor bg-white w-full text-sm text-headerColor"
            />
          </div>
          {(selectedCategory || selectedFocuses.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("");
                setSelectedFocuses([]);
              }}
              className="text-xs font-semibold text-primaryColor hover:underline self-start sm:self-center cursor-pointer px-1"
            >
              Reset filters
            </button>
          )}
        </div>

        {selectedFocuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedFocuses.map((focus) => (
              <span
                key={focus}
                className="inline-flex items-center gap-1 rounded-full border border-primaryColor/30 bg-[#E6F8F6] px-2.5 py-0.5 text-xs font-medium text-primaryColor"
              >
                <span>{focus}</span>
                <button
                  type="button"
                  aria-label={`Remove ${focus} filter`}
                  onClick={() =>
                    setSelectedFocuses((prev) =>
                      prev.filter((item) => item !== focus),
                    )
                  }
                  className="rounded-full p-0.5 hover:bg-primaryColor/15 transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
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
                selectedCategory || selectedFocuses.length > 0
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

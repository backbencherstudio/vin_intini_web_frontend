"use client";

import LikeListSkleton from "@/components/reusable/All Skleton/LikeListSkleton";
import RootDialog from "@/components/reusable/RootDialog";
import { skipToken } from "@reduxjs/toolkit/query";
import { Loader2, Search, ThumbsUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import PostLikeListCard, { LikedUserItem } from "./PostLikeListCard";

interface LikesListResponse {
  data?: LikedUserItem[];
  pagination?: {
    current_page?: number;
    per_page?: number;
    total?: number;
    last_page?: number;
  };
}

interface LikesListModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  title: string;
  targetNoun: "post" | "comment" | "reply";
  entityId: string | number;
  useQueryHook: (
    arg: { query: string } | typeof skipToken,
  ) => {
    data?: LikesListResponse;
    isLoading: boolean;
    isFetching: boolean;
  };
}

function LikesListModal({
  open,
  setOpen,
  title,
  targetNoun,
  entityId,
  useQueryHook,
}: LikesListModalProps) {
  const limit = 15;
  const [page, setPage] = useState(1);
  const [extraPages, setExtraPages] = useState<{
    key: string;
    items: LikedUserItem[];
  }>({ key: "", items: [] });
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sentinelNode, setSentinelNode] = useState<HTMLDivElement | null>(null);

  const listKey = `${open}-${entityId}-${debouncedSearch}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPage(1);
      setSearchInput("");
      setDebouncedSearch("");
      setExtraPages({ key: "", items: [] });
    }
    setOpen(nextOpen);
  };

  const queryParams = new URLSearchParams({
    page: String(page),
    per_page: String(limit),
  });
  if (debouncedSearch) {
    queryParams.set("search", debouncedSearch);
  }

  const queryArg =
    open && entityId
      ? { query: `${entityId}?${queryParams.toString()}` }
      : skipToken;

  const { data, isLoading, isFetching } = useQueryHook(queryArg);

  const items: LikedUserItem[] = (() => {
    const currentPageData = data?.data || [];
    if (page === 1) {
      return currentPageData;
    }
    const base = extraPages.key === listKey ? extraPages.items : [];
    const merged = [...base];
    for (const nextUser of currentPageData) {
      const idx = merged.findIndex((item) => item.id === nextUser.id);
      if (idx === -1) {
        merged.push(nextUser);
      } else {
        merged[idx] = nextUser;
      }
    }
    return merged;
  })();

  const totalCount = data?.pagination?.total ?? items.length;
  const currentPage = data?.pagination?.current_page ?? page;
  const lastPage = data?.pagination?.last_page ?? 1;
  const hasMore = currentPage < lastPage;

  useEffect(() => {
    if (!sentinelNode || !hasMore || isLoading || isFetching) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setExtraPages({ key: listKey, items });
          setPage((prev) => prev + 1);
        }
      },
      { rootMargin: "120px" },
    );

    observer.observe(sentinelNode);
    return () => observer.disconnect();
  }, [sentinelNode, hasMore, isLoading, isFetching, listKey, items]);

  const showInitialSkeleton = (isLoading || (isFetching && page === 1)) && items.length === 0;
  const showSearchBar = totalCount > 5 || searchInput.length > 0;

  const countLabel =
    totalCount === 1
      ? `1 person liked this ${targetNoun}`
      : `${totalCount.toLocaleString()} people liked this ${targetNoun}`;

  return (
    <RootDialog
      open={open}
      setOpen={handleOpenChange}
      hideCloseButton
      ariaLabel={title}
      ariaDescription={countLabel}
      className="sm:max-w-[480px] rounded-2xl border border-borderColor bg-white shadow-2xl"
    >
      <div className="flex flex-col max-h-[82vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-primaryColor/10 text-primaryColor flex items-center justify-center shrink-0">
              <ThumbsUp className="w-4 h-4 fill-current" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-headerColor truncate">
                  {title}
                </h2>
                {!showInitialSkeleton && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-primaryColor/10 text-primaryColor">
                    {totalCount.toLocaleString()}
                  </span>
                )}
              </div>
              <p className="text-xs text-descriptionColor truncate mt-0.5">
                {showInitialSkeleton ? "Loading reactions..." : countLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            aria-label="Close likes modal"
            className="p-2 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search (shown automatically when list has >5 likes or active query) */}
        {showSearchBar && (
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, username, or title..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-borderColor rounded-full outline-none focus:border-primaryColor transition-colors"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 rounded-full text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {showInitialSkeleton ? (
            <div className="divide-y divide-gray-100">
              {Array.from({ length: 4 }).map((_, index) => (
                <LikeListSkleton key={index} />
              ))}
            </div>
          ) : items.length > 0 ? (
            <>
              {items.map((like, index) => {
                const isLast = index === items.length - 1;
                return (
                  <div
                    key={like.id}
                    ref={isLast && hasMore ? setSentinelNode : undefined}
                  >
                    <PostLikeListCard
                      like={like}
                      onNavigate={() => handleOpenChange(false)}
                    />
                  </div>
                );
              })}

              {isFetching && page > 1 && (
                <div className="py-3 flex items-center justify-center gap-2 text-xs text-descriptionColor">
                  <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
                  <span>Loading more...</span>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-3">
                <ThumbsUp className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-headerColor">
                {debouncedSearch
                  ? "No matching people found"
                  : `No likes on this ${targetNoun} yet`}
              </p>
              <p className="text-xs text-descriptionColor mt-1">
                {debouncedSearch
                  ? "Try searching with a different name or keyword."
                  : `Be the first to react to this ${targetNoun}.`}
              </p>
            </div>
          )}
        </div>
      </div>
    </RootDialog>
  );
}

export default LikesListModal;

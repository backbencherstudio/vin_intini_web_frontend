"use client";
import GroupSkleton from "@/components/reusable/All Skleton/GroupSkleton";
import { useGetMyJoinedGroupsQuery } from "@/feature/slice/group/groupSlice";
import { useCursorQuery } from "@/hooks/useCursorPagination";
import { GroupDetailType } from "@/lib/type";
import { SearchX, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import GroupCard from "./GroupCard";
import GroupEmptyState from "./GroupEmptyState";

function GroupList() {
  const params = useSearchParams();
  const searchQuery = (params.get("search") ?? "").trim().toLowerCase();

  const queryParams = useMemo(
    () => (searchQuery ? { search: searchQuery } : {}),
    [searchQuery],
  );

  const {
    items: combinedData,
    isInitialLoading,
    isFetchingMore,
    hasMore,
    isError,
    observerRef,
  } = useCursorQuery<GroupDetailType>(
    useGetMyJoinedGroupsQuery,
    queryParams,
    {
      limit: 20,
      observerOptions: {
        rootMargin: "1500px",
      },
    },
  );

  if (isError) {
    return <div>Error loading groups</div>;
  }

  return (
    <div>
      {isInitialLoading ? (
        Array.from({ length: 6 }).map((_, index) => (
          <GroupSkleton key={index} />
        ))
      ) : combinedData.length > 0 ? (
        combinedData.map((group: GroupDetailType) => (
          <GroupCard key={group.id} group={group} />
        ))
      ) : searchQuery ? (
        <GroupEmptyState
          icon={SearchX}
          title="No groups match your search"
          description="Try a different group name, or clear the search to see all the groups you joined."
        />
      ) : (
        <GroupEmptyState
          icon={Users}
          title="You haven't joined any groups yet"
          description="Groups you join will show up here. Accept an invitation or join a suggested group to get started."
        />
      )}
      {isFetchingMore && (
        <div className="mt-4">
          <GroupSkleton />
        </div>
      )}
      {hasMore && !isFetchingMore && (
        <div ref={observerRef} className="h-4 w-full" />
      )}
    </div>
  );
}

export default GroupList;

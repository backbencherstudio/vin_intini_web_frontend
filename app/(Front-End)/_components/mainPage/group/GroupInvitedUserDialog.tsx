"use client";

import GroupSkleton from "@/components/reusable/All Skleton/GroupSkleton";
import Error from "@/components/reusable/Error";
import RootDialog from "@/components/reusable/RootDialog";
import {
  useGetInviteUsersGroupQuery,
  useGroupInviteUserMutation,
} from "@/feature/slice/group/groupSlice";
import proImage from "@/public/empty_user.jpg";
import Image from "next/image";
import { useState } from "react";
import { LuSearch } from "react-icons/lu";
import toast from "react-hot-toast";

type InviteUser = {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  title?: string;
  headline?: string;
  profile_image_url?: string;
  is_invited?: boolean;
  action_label?: string;
};

const INVITE_PAGE_SIZE = 15;

type InvitePageResponse = {
  data?: InviteUser[] | { users?: InviteUser[] };
  current_page?: number;
  last_page?: number;
};

function inviteUsersOf(data: InvitePageResponse | undefined): InviteUser[] {
  if (!data?.data) return [];
  return Array.isArray(data.data) ? data.data : data.data.users || [];
}

function InviteUserRow({
  user,
  groupId,
}: {
  user: InviteUser;
  groupId: string;
}) {
  const [groupInviteUser, { isLoading: isInviting }] =
    useGroupInviteUserMutation();

  const handleInvite = async () => {
    try {
      const payload = { user_id: user.id };
      const result = await groupInviteUser({ groupId, payload }).unwrap();
      toast.success(result?.message || "Invitation sent successfully!");
    } catch (error: any) {
      toast.error(
        error?.data?.message || error?.message || "Failed to send invitation.",
      );
    }
  };

  const displayName =
    user.name ||
    `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
    "Unknown user";
  const subtitle = user.title || user.headline || "";

  return (
    <div className="flex items-center justify-between gap-3 border-b border-borderColor/40 py-4 last:border-b-0">
      <div className="flex min-w-0 items-center gap-3">
        <div className="h-12 w-12 overflow-hidden rounded-full border border-borderColor/20 bg-gray-100 shrink-0">
          <Image
            src={user.profile_image_url || proImage}
            alt={displayName}
            width={48}
            height={48}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-headerColor">
            {displayName}
          </h3>
          <p className="truncate text-sm text-descriptionColor">
            {subtitle || "Scaling Businesses with Strategy, Systems & Growth"}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={isInviting}
        onClick={handleInvite}
        className="shrink-0 rounded-full disabled:border-borderColor border cursor-pointer disabled:bg-bgColor border-primaryColor px-5 py-2 text-sm font-semibold text-primaryColor transition-all hover:bg-primaryColor hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isInviting ? "Sending..." : user.action_label || "Send Invitation"}
      </button>
    </div>
  );
}

/** One page of invitable connections; later pages are added below with "Show more". */
function InviteUsersPage({
  groupId,
  search,
  page,
  isLastLoadedPage,
  onLoadMore,
}: {
  groupId: string;
  search: string;
  page: number;
  isLastLoadedPage: boolean;
  onLoadMore: () => void;
}) {
  const { data, isLoading, isFetching, isError } = useGetInviteUsersGroupQuery({
    id: groupId,
    search,
    page,
    per_page: INVITE_PAGE_SIZE,
  });
  const response = data as InvitePageResponse | undefined;
  const users = inviteUsersOf(response);
  const hasMore =
    Number(response?.current_page ?? page) < Number(response?.last_page ?? 0);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: page === 1 ? 5 : 2 }).map((_, index) => (
          <GroupSkleton key={index} />
        ))}
      </div>
    );
  }

  if (isError) {
    return <Error />;
  }

  if (page === 1 && users.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-descriptionColor">
        No connections found.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-1">
        {users.map((user) => (
          <InviteUserRow key={user.id} user={user} groupId={groupId} />
        ))}
      </div>
      {isLastLoadedPage && hasMore && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            disabled={isFetching}
            onClick={onLoadMore}
            className="rounded-full border border-primaryColor px-5 py-2 text-sm font-semibold text-primaryColor transition-all hover:bg-primaryColor hover:text-white disabled:opacity-60 cursor-pointer"
          >
            Show more
          </button>
        </div>
      )}
    </>
  );
}

function GroupInvitedUserDialog({
  open,
  setOpen,
  groupId,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  groupId: string;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [pageCount, setPageCount] = useState(1);

  const applySearch = () => {
    setSearch(searchInput.trim());
    setPageCount(1);
  };

  return (
    <RootDialog open={open} setOpen={setOpen} className="max-w-190">
      <div className="bg-white rounded-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-borderColor px-4 md:px-5 py-4">
          <h2 className="text-lg md:text-xl font-semibold text-headerColor">
            Send Invitation to Your Connection
          </h2>
        </div>

        <div className="px-4 md:px-5 pt-4 pb-5">
          <form
            className="flex flex-col md:flex-row gap-3 md:items-center mb-4"
            onSubmit={(event) => {
              event.preventDefault();
              applySearch();
            }}
          >
            <div className="w-full relative">
              <input
                type="text"
                name="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search connections"
                className="w-full rounded-full border border-borderColor py-3 pl-11 pr-4 text-sm outline-none focus:border-primaryColor"
              />
              <LuSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-descriptionColor" />
            </div>
            <button
              type="submit"
              className="rounded-full bg-primaryColor px-7 py-3 text-sm font-semibold text-white transition-all hover:bg-primaryColor/90 active:scale-95"
            >
              Search
            </button>
          </form>

          <div className="max-h-[60vh] overflow-y-auto pr-1">
            {Array.from({ length: pageCount }, (_, index) => (
              <InviteUsersPage
                key={`${search}:${index + 1}`}
                groupId={groupId}
                search={search}
                page={index + 1}
                isLastLoadedPage={index + 1 === pageCount}
                onLoadMore={() => setPageCount((count) => count + 1)}
              />
            ))}
          </div>
        </div>
      </div>
    </RootDialog>
  );
}

export default GroupInvitedUserDialog;

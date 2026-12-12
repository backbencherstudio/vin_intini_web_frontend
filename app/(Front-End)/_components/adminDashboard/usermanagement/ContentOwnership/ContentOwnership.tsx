"use client";

import RefreshButton from "@/app/(Front-End)/_components/adminDashboard/usermanagement/RefreshButton";
import { UserAvatar } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserIdentity";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import Pagination from "@/components/reusable/Pagination";
import { useGetAdminGroupMembersQuery } from "@/feature/slice/admin/groups/adminGroupApi";
import {
  useGetPlatformContentQuery,
  useGetUsersQuery,
  useMakePlatformGroupAdminMutation,
  useTransferPlatformContentMutation,
} from "@/feature/slice/admin/user-management";
import type { PlatformContentItem, PlatformContentType } from "@/feature/slice/admin/user-management/userTypes";
import { ArrowRightLeft, Building2, FileText, SearchIcon, ShieldCheck, UsersRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const PAGE_SIZE = 20;

const TABS: { type: PlatformContentType; label: string; icon: React.ElementType }[] = [
  { type: "group", label: "Groups", icon: UsersRound },
  { type: "company", label: "Company pages", icon: Building2 },
  { type: "publication", label: "Publications", icon: FileText },
];

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
  return firstFieldError || data?.message || fallback;
};

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—";

/** Debounced text, so typing doesn't send a request per keystroke. */
function useDebounced(value: string, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value.trim()), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function ContentOwnership() {
  const [type, setType] = useState<PlatformContentType>("group");
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const search = useDebounced(searchText);
  const [assignTarget, setAssignTarget] = useState<PlatformContentItem | null>(null);
  const [adminTarget, setAdminTarget] = useState<PlatformContentItem | null>(null);

  const { currentData, data, isLoading, isFetching, isError, refetch } = useGetPlatformContentQuery({
    type,
    search: search || undefined,
    page,
    per_page: PAGE_SIZE,
  });
  const rows = currentData?.data ?? [];
  const counts = data?.counts;
  const total = currentData?.pagination?.total ?? 0;
  const waiting = !currentData && (isLoading || isFetching);
  const tab = TABS.find((item) => item.type === type) ?? TABS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-headerColor">Content ownership</h1>
          <p className="mt-1 max-w-3xl text-sm text-[#777980]">
            When a member deletes their account, their groups, company page and publications stay on the network and
            are held by Mind Unite. Give each one a new owner, or make a group member its admin.
          </p>
        </div>
        <div className="shrink-0">
          <RefreshButton onRefresh={() => refetch()} refreshing={isFetching} label="Refresh content ownership" />
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-4 [scrollbar-width:none]" role="tablist">
          {TABS.map((item) => {
            const active = item.type === type;
            return (
              <button
                key={item.type}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setType(item.type);
                  setPage(1);
                }}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm transition cursor-pointer ${
                  active
                    ? "border-primaryColor font-semibold text-primaryColor"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {counts && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active ? "bg-[#D3F4EF] text-primaryColor" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {counts[item.type].toLocaleString()}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="border-b border-gray-200 p-3">
          <label className="relative block">
            <span className="sr-only">Search {tab.label.toLowerCase()}</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value);
                setPage(1);
              }}
              placeholder={`Search ${tab.label.toLowerCase()} by name`}
              maxLength={100}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
            {searchText && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchText("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
        </div>

        {isError && (
          <div role="alert" className="flex items-center justify-between border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>Could not load content.</span>
            <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
              Try again
            </button>
          </div>
        )}

        <div className={`overflow-x-auto transition-opacity ${isFetching && currentData ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/60 text-xs text-gray-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">{tab.label.replace(/s$/, "")}</th>
                <th className="px-4 py-2.5 font-medium">Previously owned by</th>
                <th className="px-4 py-2.5 font-medium">Held since</th>
                <th className="px-4 py-2.5 font-medium">{type === "group" ? "Members" : "Status"}</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {waiting ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={5} className="px-4 py-3">
                      <div className="h-9 animate-pulse rounded-md bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : !currentData && isError ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center text-sm text-[#777980]">
                    The list could not be loaded. Use Try again above.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF8F6] text-[#04A1B7]">
                      <tab.icon className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-sm font-semibold text-headerColor">
                      {search ? `No results for “${search}”` : `No ${tab.label.toLowerCase()} need a new owner`}
                    </p>
                    <p className="mt-1 text-xs text-[#777980]">
                      {search
                        ? "Try a different name."
                        : `${tab.label} from deleted accounts will appear here.`}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr key={item.id} className="align-middle">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF8F6] text-[#04A1B7]">
                          <tab.icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-headerColor">{item.name || "Untitled"}</p>
                          {item.subtitle && <p className="truncate text-xs text-[#777980]">{item.subtitle}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {item.previous_owner ? (
                        <>
                          <p className="text-headerColor">{item.previous_owner.name || "Unnamed member"}</p>
                          <p className="text-xs text-[#777980]">
                            {item.previous_owner.email} · <span className="text-[#EB3D4D]">account deleted</span>
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-[#777980]">Created by Mind Unite</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatDate(item.handed_over_at ?? item.created_at)}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {type === "group" ? (
                        <span>
                          {(item.members_count ?? 0).toLocaleString()} active
                          {item.is_suspended && <span className="ml-2 text-xs text-[#EB3D4D]">Suspended</span>}
                        </span>
                      ) : (
                        <span className="capitalize">{item.status || "—"}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {type === "group" && (
                          <button
                            type="button"
                            onClick={() => setAdminTarget(item)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-headerColor transition hover:border-[#04A1B7]/40 hover:text-[#04A1B7] cursor-pointer"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Make admin
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAssignTarget(item)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#04A1B7] px-3 text-xs font-semibold text-white transition hover:bg-[#038A9D] cursor-pointer"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          Assign owner
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <div className="border-t border-gray-200 px-4 py-3">
            <Pagination
              page={currentData?.pagination?.current_page || page}
              pageSize={currentData?.pagination?.per_page || PAGE_SIZE}
              total={total}
              totalPages={currentData?.pagination?.last_page ?? 0}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <AssignOwnerDialog item={assignTarget} onClose={() => setAssignTarget(null)} />
      <MakeGroupAdminDialog group={adminTarget} onClose={() => setAdminTarget(null)} />
    </div>
  );
}

function AssignOwnerDialog({ item, onClose }: { item: PlatformContentItem | null; onClose: () => void }) {
  const [searchText, setSearchText] = useState("");
  const search = useDebounced(searchText);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [lastItemId, setLastItemId] = useState<number | null>(null);
  const [transfer, { isLoading }] = useTransferPlatformContentMutation();

  // A different item opens with a clean form.
  if ((item?.id ?? null) !== lastItemId) {
    setLastItemId(item?.id ?? null);
    setSearchText("");
    setSelectedId(null);
    setNote("");
  }

  const { currentData, isFetching } = useGetUsersQuery(
    { query: { status: "active", search: search || undefined, per_page: 8 } },
    { skip: !item },
  );
  const candidates = currentData?.data ?? [];
  const kind = item?.type === "company" ? "company page" : item?.type ?? "item";

  const submit = async () => {
    if (!item || selectedId === null) return;
    try {
      const result = await transfer({ type: item.type, id: item.id, new_owner_id: selectedId, note: note.trim() || undefined }).unwrap();
      toast.success(result.message);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not change the owner."));
    }
  };

  return (
    <CustomModal
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
      title="Assign a new owner"
      size="sm"
    >
      {item && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Choose the member who will own <span className="font-semibold text-headerColor">{item.name}</span>.
            {item.type === "group" && " They also become the group's admin."}
            {item.type === "company" && " A member can run only one company page."}
          </p>

          <label className="relative block">
            <span className="sr-only">Search members</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search members by name, email or username"
              maxLength={100}
              autoFocus
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </label>

          <ul className="max-h-72 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200" role="listbox">
            {!currentData && isFetching ? (
              Array.from({ length: 3 }).map((_, index) => (
                <li key={index} className="p-3">
                  <div className="h-8 animate-pulse rounded bg-gray-100" />
                </li>
              ))
            ) : candidates.length === 0 ? (
              <li className="p-6 text-center text-sm text-[#777980]">No active members match.</li>
            ) : (
              candidates.map((candidate) => {
                const runsCompany = item.type === "company" && Boolean(candidate.company);
                const selected = selectedId === candidate.id;
                return (
                  <li key={candidate.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={runsCompany}
                      onClick={() => setSelectedId(candidate.id)}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
                        selected ? "bg-[#EDF8F6]" : "hover:bg-gray-50"
                      }`}
                    >
                      <UserAvatar user={candidate} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-headerColor">{candidate.full_name}</span>
                        <span className="block truncate text-xs text-[#777980]">
                          {runsCompany ? `Already runs ${candidate.company?.name}` : candidate.email}
                        </span>
                      </span>
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border-2 ${selected ? "border-[#04A1B7] bg-[#04A1B7] shadow-[inset_0_0_0_2px_white]" : "border-gray-300"}`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          <label className="block">
            <span className="text-xs font-medium text-gray-600">Note (optional, kept in the ownership history)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              rows={2}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="h-9 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={selectedId === null || isLoading}
              className="h-9 rounded-lg bg-[#04A1B7] px-4 text-sm font-semibold text-white transition hover:bg-[#038A9D] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? "Saving…" : `Give ${kind} to member`}
            </button>
          </div>
        </div>
      )}
    </CustomModal>
  );
}

function MakeGroupAdminDialog({ group, onClose }: { group: PlatformContentItem | null; onClose: () => void }) {
  const [searchText, setSearchText] = useState("");
  const search = useDebounced(searchText);
  const [makeAdmin, { isLoading, originalArgs }] = useMakePlatformGroupAdminMutation();

  const { currentData, isFetching, isError, refetch } = useGetAdminGroupMembersQuery(
    { id: group?.id ?? 0, status: "active", search: search || undefined, per_page: 20 },
    { skip: !group },
  );
  const members = (currentData?.data ?? []).filter((member) => !member.is_suspended);

  const promote = async (userId: number) => {
    if (!group) return;
    try {
      const result = await makeAdmin({ groupId: group.id, user_id: userId }).unwrap();
      toast.success(result.message);
    } catch (error) {
      toast.error(errorMessage(error, "Could not make this member an admin."));
    }
  };

  return (
    <CustomModal
      open={Boolean(group)}
      onOpenChange={(open) => {
        if (!open && !isLoading) {
          setSearchText("");
          onClose();
        }
      }}
      title="Make a member group admin"
      size="sm"
    >
      {group && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Group admins of <span className="font-semibold text-headerColor">{group.name}</span> can manage members and
            posts. Ownership stays with Mind Unite until you assign an owner.
          </p>
          <label className="relative block">
            <span className="sr-only">Search group members</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search members of this group"
              maxLength={100}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </label>
          <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
            {!currentData && isFetching ? (
              Array.from({ length: 3 }).map((_, index) => (
                <li key={index} className="p-3">
                  <div className="h-8 animate-pulse rounded bg-gray-100" />
                </li>
              ))
            ) : !currentData && isError ? (
              <li role="alert" className="p-6 text-center text-sm text-red-700">
                The members could not be loaded.{" "}
                <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
                  Try again
                </button>
              </li>
            ) : members.length === 0 ? (
              <li className="p-6 text-center text-sm text-[#777980]">
                {search ? "No member matches." : "This group has no active members yet."}
              </li>
            ) : (
              members.map((member) => {
                const isAdmin = member.role === "admin" || member.is_creator;
                const saving = isLoading && originalArgs?.user_id === member.id;
                return (
                  <li key={member.id} className="flex items-center gap-3 px-3 py-2.5">
                    <UserAvatar user={{ full_name: member.name, profile_image_url: member.profile_image_url }} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-headerColor">{member.name}</span>
                      <span className="block truncate text-xs text-[#777980]">{member.email}</span>
                    </span>
                    {isAdmin ? (
                      <span className="rounded-full bg-[#EDF8F6] px-2.5 py-1 text-[11px] font-semibold text-[#04A1B7]">Admin</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => promote(member.id)}
                        disabled={isLoading}
                        className="h-8 rounded-lg border border-[#04A1B7]/40 px-3 text-xs font-semibold text-[#04A1B7] transition hover:bg-[#EDF8F6] disabled:opacity-50 cursor-pointer"
                      >
                        {saving ? "Saving…" : "Make admin"}
                      </button>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </CustomModal>
  );
}

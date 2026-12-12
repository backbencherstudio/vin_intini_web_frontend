"use client";

import { adminUserProfileHref } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserIdentity";
import RefreshButton from "@/app/(Front-End)/_components/adminDashboard/usermanagement/RefreshButton";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import Pagination from "@/components/reusable/Pagination";
import { useGetLeaveRequestsQuery } from "@/feature/slice/admin/user-management";
import type { LeaveRequest, LeaveRequestSort } from "@/feature/slice/admin/user-management/userTypes";
import { CalendarClock, Info, MessageSquareQuote, SearchIcon, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const PAGE_SIZE = 20;
// Past this length the table cell clamps the reason, so offer the full text.
const LONG_REASON = 90;

const SORT_OPTIONS: { value: LeaveRequestSort; label: string }[] = [
  { value: "soonest", label: "Deleting soonest" },
  { value: "newest", label: "Newest request" },
  { value: "oldest", label: "Oldest request" },
];

function TimeLeft({ row }: { row: LeaveRequest }) {
  const days = row.days_left;
  if (days === null || days === undefined) return <span className="text-gray-400">—</span>;

  if (days < 0) {
    // The date passed but nothing removed the account: the purge job is not running.
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-red-700">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
        Overdue by {Math.abs(days)} {Math.abs(days) === 1 ? "day" : "days"}
      </span>
    );
  }

  const urgent = days <= 3;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-700">
      <span className={`h-1.5 w-1.5 rounded-full ${urgent ? "bg-amber-500" : "bg-gray-300"}`} aria-hidden="true" />
      {days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"} left`}
    </span>
  );
}

export default function DeletionRequests() {
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<LeaveRequestSort>("soonest");
  const [openReason, setOpenReason] = useState<LeaveRequest | null>(null);

  // Debounce typing so every keystroke doesn't hit the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchText.trim();
      if (trimmed !== search) {
        setSearch(trimmed);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const { currentData: data, isLoading, isFetching, isError, refetch } = useGetLeaveRequestsQuery({
    query: { page, per_page: PAGE_SIZE, search: search || undefined, sort },
  });

  const rows = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;
  // Counted by the server across every page, not just the rows shown.
  const overdue = data?.overdue_count ?? 0;
  const waiting = !data && (isLoading || isFetching);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Deletion requests</h1>
          <p className="mt-1 text-sm text-gray-500">
            Members who asked to delete their account. They are signed out and hidden straight away, and can restore the
            account by signing in again before the deletion date.
          </p>
        </div>
        <div className="shrink-0">
          <RefreshButton onRefresh={() => refetch()} refreshing={isFetching} label="Refresh deletion requests" />
        </div>
      </div>

      {overdue > 0 && (
        <div role="status" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {overdue} {overdue === 1 ? "account is" : "accounts are"} past the deletion date but still stored. The scheduled
            clean-up job is not running on this server.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-gray-200 p-3 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search deletion requests</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search by name or email"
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
          <select
            aria-label="Sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as LeaveRequestSort);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 cursor-pointer"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {isError && (
          <div role="alert" className="flex items-center justify-between border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>Could not load deletion requests.</span>
            <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
              Try again
            </button>
          </div>
        )}

        <div className={`overflow-x-auto transition-opacity ${isFetching && data ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/60 text-xs text-gray-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Member</th>
                <th className="px-4 py-2.5 font-medium">Reason given</th>
                <th className="px-4 py-2.5 font-medium">Requested</th>
                <th className="px-4 py-2.5 font-medium">Deletes on</th>
                <th className="px-4 py-2.5 font-medium">Time left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {waiting ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={5} className="px-4 py-3">
                      <div className="h-9 animate-pulse rounded-md bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : !data && isError ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center text-sm text-gray-500">
                    The deletion requests could not be loaded. Use Try again above.
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <Trash2 className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-900">No deletion requests</p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {search ? "Nothing matches your search." : "No member has asked to delete their account."}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="px-4 py-3">
                      <Link href={adminUserProfileHref(row.user_id)} className="font-medium text-gray-900 hover:underline">
                        {row.full_name || "Unnamed member"}
                      </Link>
                      <p className="text-xs text-gray-500">{row.email}</p>
                    </td>
                    <td className="max-w-[22rem] px-4 py-3">
                      {row.reason ? (
                        <>
                          <p className="line-clamp-2 break-words text-gray-700">{row.reason}</p>
                          {(row.reason.length > LONG_REASON || row.reason.includes("\n")) && (
                            <button
                              type="button"
                              onClick={() => setOpenReason(row)}
                              className="mt-1 text-xs font-semibold text-[#04A1B7] hover:text-[#038A9D] hover:underline cursor-pointer"
                            >
                              Read full reason
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-gray-400">No reason given</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{row.request_date}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{row.permanently_delete || "—"}</td>
                    <td className="px-4 py-3">
                      <TimeLeft row={row} />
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
              page={data?.pagination?.current_page || page}
              pageSize={data?.pagination?.per_page || PAGE_SIZE}
              total={total}
              totalPages={data?.pagination?.last_page ?? 0}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <CustomModal
        open={Boolean(openReason)}
        onOpenChange={(open) => {
          if (!open) setOpenReason(null);
        }}
        title="Reason for leaving"
        size="sm"
      >
        {openReason && (
          <div className="space-y-4">
            <div>
              <Link
                href={adminUserProfileHref(openReason.user_id)}
                className="font-semibold text-headerColor hover:underline"
              >
                {openReason.full_name || "Unnamed member"}
              </Link>
              <p className="text-xs text-gray-500">{openReason.email}</p>
            </div>
            <div className="flex gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-[#04A1B7]" />
              <p className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-6 text-gray-800">
                {openReason.reason}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" />
                Requested {openReason.request_date}
              </span>
              <span>Deletes on {openReason.permanently_delete || "—"}</span>
              <TimeLeft row={openReason} />
            </div>
          </div>
        )}
      </CustomModal>
    </div>
  );
}

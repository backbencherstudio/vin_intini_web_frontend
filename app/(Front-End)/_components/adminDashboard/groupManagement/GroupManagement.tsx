"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { SafeImage } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserDetailsUi";
import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import {
  type AdminGroup,
  type AdminGroupSort,
  type AdminGroupStatusFilter,
  useGetAdminGroupsQuery,
} from "@/feature/slice/admin/groups/adminGroupApi";
import { Ban, Eye, Flag, Globe, Lock, RefreshCw, Search, ShieldCheck, Sparkles, UsersRound, X } from "lucide-react";
import { useEffect, useState } from "react";

const PAGE_SIZE = 20;

const STATUS_TABS: { id: AdminGroupStatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "reported", label: "Reported" },
  { id: "suspended", label: "Suspended" },
];

const SORT_OPTIONS: { value: AdminGroupSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "members", label: "Most members" },
  { value: "reports", label: "Most reported" },
];

/**
 * Every member-created group in one place: find a group, see who runs it and
 * how active it is, and suspend or restore it from the inspector.
 */
export default function GroupManagement() {
  const { openGroup } = useAdminInspector();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminGroupStatusFilter>("all");
  const [type, setType] = useState<"all" | "public" | "private">("all");
  const [sort, setSort] = useState<AdminGroupSort>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminGroupsQuery({
    search: search || undefined,
    status,
    type,
    sort,
    page,
    per_page: pageSize,
  });

  const groups = data?.data ?? [];
  const summary = data?.summary;
  const pagination = data?.pagination;

  const cards = [
    { label: "Total groups", value: summary?.total_groups, hint: `${summary?.new_this_month ?? 0} created this month`, icon: UsersRound, tone: "text-gray-900 bg-gray-50", filter: "all" as const },
    { label: "Public / Private", value: summary ? `${summary.public_groups} / ${summary.private_groups}` : undefined, hint: "Private groups are members-only", icon: Globe, tone: "text-sky-700 bg-sky-50", filter: null },
    { label: "With open reports", value: summary?.reported_groups, hint: "Waiting in the Safety queue", icon: Flag, tone: "text-amber-700 bg-amber-50", filter: "reported" as const },
    { label: "Suspended", value: summary?.suspended_groups, hint: "Hidden from members", icon: Ban, tone: "text-red-700 bg-red-50", filter: "suspended" as const },
  ];

  const hasFilters = search !== "" || status !== "all" || type !== "all" || sort !== "newest";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 md:text-2xl">Group Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review member-created groups, their creators and activity. Suspend a group to hide it and its posts from members.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition hover:border-[#04A1B7]/40 hover:text-[#04A1B7] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const active = card.filter !== null && card.filter === status && card.filter !== "all";
          const Tag = card.filter ? "button" : "div";
          return (
            <Tag
              key={card.label}
              {...(card.filter
                ? {
                    type: "button" as const,
                    onClick: () => {
                      setStatus(card.filter);
                      setPage(1);
                    },
                  }
                : {})}
              className={`rounded-xl border p-5 text-left shadow-2xs transition-all ${card.filter ? "hover:shadow-md cursor-pointer" : ""} ${
                active ? "border-[#04A1B7] ring-2 ring-[#04A1B7]/20" : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {isLoading || card.value === undefined ? "…" : typeof card.value === "number" ? card.value.toLocaleString() : card.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{card.hint}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.tone}`}>
                  <card.icon className="h-5 w-5" />
                </div>
              </div>
            </Tag>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            aria-label="Search groups"
            placeholder="Search group name, #ID, or creator name / email…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50/60 pl-9 pr-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#04A1B7] focus:bg-white focus:ring-2 focus:ring-[#04A1B7]/15"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatus(tab.id);
                  setPage(1);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  status === tab.id ? "bg-[#04A1B7] font-semibold text-white shadow-2xs" : "text-gray-600 hover:bg-white hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <select
            aria-label="Filter by group type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as typeof type);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-[#04A1B7]"
          >
            <option value="all">Public & private</option>
            <option value="public">Public only</option>
            <option value="private">Private only</option>
          </select>
          <select
            aria-label="Sort groups"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as AdminGroupSort);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-[#04A1B7]"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setStatus("all");
                setType("all");
                setSort("newest");
                setPage(1);
              }}
              className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3.5">Group</th>
                <th className="px-4 py-3.5">Creator</th>
                <th className="px-4 py-3.5 text-right">Members</th>
                <th className="px-4 py-3.5 text-right">Posts</th>
                <th className="px-4 py-3.5 text-center">Reports</th>
                <th className="px-4 py-3.5">Created</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 py-4">
                      <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-red-500" role="alert">
                    Could not load groups.{" "}
                    <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-gray-400">
                      <ShieldCheck className="h-10 w-10 text-teal-500/60" />
                      <p className="text-sm font-semibold text-gray-700">No groups match these filters</p>
                      <p className="text-xs text-gray-500">Groups members create appear here.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                groups.map((group) => <GroupRow key={group.id} group={group} onOpen={() => openGroup(group.id)} />)
              )}
            </tbody>
          </table>
        </div>
        {pagination && pagination.total > 0 && (
          <div className="border-t border-gray-200 px-5 py-3.5">
            <AdminPagination
              pagination={{
                current_page: pagination.current_page,
                total: pagination.total,
                total_page: pagination.last_page,
                limit: pagination.per_page,
              }}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function GroupRow({ group, onOpen }: { group: AdminGroup; onOpen: () => void }) {
  return (
    <tr onClick={onOpen} className={`cursor-pointer transition-colors hover:bg-gray-50/80 ${group.is_suspended ? "bg-red-50/30" : ""}`}>
      <td className="max-w-[300px] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 text-gray-400">
            <SafeImage src={group.logo_url} alt="" className="object-cover" fallback={<UsersRound className="h-5 w-5" />} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900">{group.name}</p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-0.5">
                {group.type === "private" ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                {group.type === "private" ? "Private" : "Public"}
              </span>
              <span>· #{group.id}</span>
              {group.discoverability === "unlisted" && <span>· Unlisted</span>}
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5">
        {group.creator ? (
          <div className="min-w-0">
            <p className="max-w-[180px] truncate text-sm font-medium text-gray-900">{group.creator.name}</p>
            <p className="max-w-[180px] truncate text-xs text-gray-500">{group.creator.email}</p>
          </div>
        ) : (
          <span className="text-xs italic text-gray-400">Unknown</span>
        )}
      </td>
      <td className="px-4 py-3.5 text-right tabular-nums text-gray-800">{group.members_count.toLocaleString()}</td>
      <td className="px-4 py-3.5 text-right tabular-nums text-gray-800">{group.posts_count.toLocaleString()}</td>
      <td className="px-4 py-3.5 text-center">
        {group.open_reports_count > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
            <Flag className="h-3 w-3" /> {group.open_reports_count} open
          </span>
        ) : group.reports_count > 0 ? (
          <span className="text-xs text-gray-500">{group.reports_count} closed</span>
        ) : (
          <span className="text-xs text-gray-300">—</span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-gray-600">{group.created_at_formatted ?? "—"}</td>
      <td className="px-4 py-3.5 text-center">
        {group.is_suspended ? (
          <span
            title={group.suspension_reason ?? undefined}
            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700"
          >
            <Ban className="h-3 w-3" /> Suspended
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3 w-3" /> Active
          </span>
        )}
      </td>
      <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          title="Review group"
          aria-label={`Review ${group.name}`}
          onClick={onOpen}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-[#04A1B7] hover:bg-[#04A1B7]/10 hover:text-[#04A1B7] cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      </td>
    </tr>
  );
}

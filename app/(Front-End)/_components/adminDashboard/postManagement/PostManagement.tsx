"use client";

import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import {
  type AdminPost,
  type AdminPostBulkAction,
  type AdminPostStatus,
  type AdminPostType,
  type AdminPostVisibility,
  type GetAdminPostsParams,
  useBulkModerateAdminPostsMutation,
  useDeleteAdminPostMutation,
  useGetAdminPostsQuery,
  useHideAdminPostMutation,
  useRestoreAdminPostMutation,
} from "@/feature/slice/admin/posts/adminPostApi";
import { CommentIcon, LikeIcon } from "@/public/svgIcons/Icons";
import {
  CalendarDays,
  Eye,
  EyeOff,
  FileText,
  Flag,
  ImageIcon,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Video,
  X,
} from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import {
  AdminUserLink,
  Avatar,
  DeletePostModal,
  getErrorMessage,
  HidePostModal,
  PostStatusBadge,
  PostTypeBadge,
  VISIBILITY_LABELS,
  VisibilityChip,
} from "./PostModerationShared";

const PAGE_SIZE = 20;

type TypeFilter = "all" | AdminPostType;
type StatusFilter = "all" | AdminPostStatus;

const TYPE_TABS: { id: TypeFilter; label: string; summaryKey: "total_posts" | "user_posts" | "group_posts" | "company_posts" }[] = [
  { id: "all", label: "All Posts", summaryKey: "total_posts" },
  { id: "user", label: "User Posts", summaryKey: "user_posts" },
  { id: "group", label: "Group Posts", summaryKey: "group_posts" },
  { id: "company", label: "Company Posts", summaryKey: "company_posts" },
];

const SORT_OPTIONS: { value: NonNullable<GetAdminPostsParams["sort"]>; label: string }[] = [
  { value: "latest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "most_reported", label: "Most reported" },
  { value: "most_liked", label: "Most liked" },
  { value: "most_commented", label: "Most commented" },
];

const MEDIA_OPTIONS: { value: "all" | NonNullable<GetAdminPostsParams["media"]>; label: string }[] = [
  { value: "all", label: "Any content" },
  { value: "with_media", label: "With media" },
  { value: "image", label: "With images" },
  { value: "video", label: "With videos" },
  { value: "text_only", label: "Text only" },
];

const REPORTED_OPTIONS: { value: "all" | NonNullable<GetAdminPostsParams["reported"]>; label: string }[] = [
  { value: "all", label: "Any report state" },
  { value: "open", label: "Open reports" },
  { value: "any", label: "Ever reported" },
  { value: "none", label: "Never reported" },
];

type PendingAction =
  | { kind: "hide"; ids: number[] }
  | { kind: "delete"; ids: number[] }
  | null;

export default function PostManagement() {
  // "Review this group's posts" from Group Management links here with ?group_id=.
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const groupIdParam = Number(searchParams.get("group_id"));
  const groupFilter = Number.isInteger(groupIdParam) && groupIdParam > 0 ? groupIdParam : null;
  const clearGroupFilter = () => router.replace(pathname);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | AdminPostVisibility>("all");
  const [mediaFilter, setMediaFilter] = useState<(typeof MEDIA_OPTIONS)[number]["value"]>("all");
  const [reportedFilter, setReportedFilter] = useState<(typeof REPORTED_OPTIONS)[number]["value"]>("all");
  const [sort, setSort] = useState<NonNullable<GetAdminPostsParams["sort"]>>("latest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [rawSelectedIds, setSelectedIds] = useState<number[]>([]);
  const inspector = useAdminInspector();
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams: GetAdminPostsParams = {
    search: debouncedSearch || undefined,
    type: typeFilter === "all" ? undefined : typeFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
    visibility: visibilityFilter === "all" ? undefined : visibilityFilter,
    media: mediaFilter === "all" ? undefined : mediaFilter,
    reported: reportedFilter === "all" ? undefined : reportedFilter,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    group_id: groupFilter ?? undefined,
    sort,
    page,
    per_page: pageSize,
  };

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminPostsQuery(queryParams);
  const [hidePost, { isLoading: isHiding }] = useHideAdminPostMutation();
  const [restorePost] = useRestoreAdminPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeleteAdminPostMutation();
  const [bulkModerate, { isLoading: isBulkWorking }] = useBulkModerateAdminPostsMutation();

  const posts = useMemo(() => data?.data ?? [], [data]);
  const pagination = data?.pagination;
  const summary = data?.summary ?? {
    total_posts: 0,
    active_posts: 0,
    hidden_posts: 0,
    user_posts: 0,
    group_posts: 0,
    company_posts: 0,
    reported_posts: 0,
    today_posts: 0,
  };

  // Selections only make sense for rows currently on screen.
  const selectedIds = rawSelectedIds.filter((id) => posts.some((post) => post.id === id));

  const resetPage = () => setPage(1);
  const hasAdvancedFilters =
    visibilityFilter !== "all" || mediaFilter !== "all" || reportedFilter !== "all" || dateFrom !== "" || dateTo !== "" || sort !== "latest";

  const clearFilters = () => {
    setSearchInput("");
    setTypeFilter("all");
    setStatusFilter("all");
    setVisibilityFilter("all");
    setMediaFilter("all");
    setReportedFilter("all");
    setSort("latest");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const allOnPageSelected = posts.length > 0 && posts.every((post) => selectedIds.includes(post.id));
  const selectedPosts = posts.filter((post) => selectedIds.includes(post.id));
  const selectedHiddenCount = selectedPosts.filter((post) => post.status === "hidden").length;
  const selectedActiveCount = selectedPosts.length - selectedHiddenCount;

  const toggleSelectAll = () => {
    setSelectedIds(allOnPageSelected ? [] : posts.map((post) => post.id));
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const runBulk = async (action: AdminPostBulkAction, ids: number[], reason?: string, notifyAuthor = true) => {
    try {
      const res = await bulkModerate({ action, post_ids: ids, reason, notify_author: notifyAuthor }).unwrap();
      toast.success(res.message);
      setSelectedIds([]);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "Bulk action failed."));
      return false;
    }
  };

  const handleConfirmHide = async (reason: string, notifyAuthor: boolean) => {
    if (!pendingAction || pendingAction.kind !== "hide") return;
    const { ids } = pendingAction;

    if (ids.length > 1) {
      if (await runBulk("hide", ids, reason, notifyAuthor)) setPendingAction(null);
      return;
    }

    try {
      const res = await hidePost({ id: ids[0], reason, notify_author: notifyAuthor }).unwrap();
      toast.success(res.message);
      setPendingAction(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to hide post."));
    }
  };

  const handleConfirmDelete = async (reason: string, notifyAuthor: boolean) => {
    if (!pendingAction || pendingAction.kind !== "delete") return;
    const { ids } = pendingAction;

    if (ids.length > 1) {
      if (await runBulk("delete", ids, reason || undefined, notifyAuthor)) setPendingAction(null);
      return;
    }

    try {
      const res = await deletePost({ id: ids[0], reason: reason || undefined, notify_author: notifyAuthor }).unwrap();
      toast.success(res.message);
      setPendingAction(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete post."));
    }
  };

  const handleRestore = async (post: Pick<AdminPost, "id">) => {
    setRestoringId(post.id);
    try {
      const res = await restorePost({ id: post.id }).unwrap();
      toast.success(res.message);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to restore post."));
    } finally {
      setRestoringId(null);
    }
  };

  const kpiCards: {
    label: string;
    value: number;
    hint: string;
    accent: string;
    iconWrap: string;
    Icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      label: "Total Posts",
      value: summary.total_posts,
      hint: `${summary.today_posts} published today`,
      accent: "text-gray-900",
      iconWrap: "bg-cyan-50 text-[#04A1B7]",
      Icon: Newspaper,
      active: statusFilter === "all" && reportedFilter === "all",
      onClick: () => {
        setStatusFilter("all");
        setReportedFilter("all");
        resetPage();
      },
    },
    {
      label: "Live",
      value: summary.active_posts,
      hint: "Visible on the platform",
      accent: "text-emerald-600",
      iconWrap: "bg-emerald-50 text-emerald-600",
      Icon: ShieldCheck,
      active: statusFilter === "active" && reportedFilter === "all",
      onClick: () => {
        setStatusFilter("active");
        setReportedFilter("all");
        resetPage();
      },
    },
    {
      label: "Hidden",
      value: summary.hidden_posts,
      hint: "Taken down by moderators",
      accent: "text-red-600",
      iconWrap: "bg-red-50 text-red-600",
      Icon: EyeOff,
      active: statusFilter === "hidden",
      onClick: () => {
        setStatusFilter("hidden");
        setReportedFilter("all");
        resetPage();
      },
    },
    {
      label: "Needs Review",
      value: summary.reported_posts,
      hint: "Posts with open reports",
      accent: "text-amber-600",
      iconWrap: "bg-amber-50 text-amber-600",
      Icon: Flag,
      active: reportedFilter === "open",
      onClick: () => {
        setStatusFilter("all");
        setReportedFilter("open");
        setSort("most_reported");
        resetPage();
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl">Post Management</h1>
            {summary.reported_posts > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {summary.reported_posts} need review
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Review, edit, hide, restore, or delete every post on the platform — user, group, and
            company page posts.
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

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
              card.active ? "border-[#04A1B7] bg-teal-50/30 ring-2 ring-[#04A1B7]/20" : "border-gray-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">{card.label}</p>
                <p className={`mt-2 text-2xl font-bold ${card.accent}`}>
                  {isLoading ? "…" : card.value.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-gray-500">{card.hint}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconWrap}`}>
                <card.Icon className="h-5 w-5" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {groupFilter !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#04A1B7]/30 bg-[#04A1B7]/5 px-3.5 py-2 text-sm">
          <span className="text-gray-700">
            Showing only posts shared in <span className="font-semibold text-gray-900">group #{groupFilter}</span>, including hidden ones.
          </span>
          <button
            type="button"
            onClick={clearGroupFilter}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#04A1B7] hover:underline cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Show all posts
          </button>
        </div>
      )}

      {/* Type pills */}
      <div className="flex flex-wrap items-center gap-2">
        {TYPE_TABS.map((tab) => {
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTypeFilter(tab.id);
                setVisibilityFilter("all");
                resetPage();
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "border-[#04A1B7] bg-[#04A1B7] text-white shadow-2xs"
                  : "border-gray-200 bg-white text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"}`}
              >
                {summary[tab.summaryKey]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search caption, author name/email, company, group, or #post ID…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50/60 pl-9 pr-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#04A1B7] focus:bg-white focus:ring-2 focus:ring-[#04A1B7]/15"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Live" },
                { id: "hidden", label: "Hidden" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  resetPage();
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  statusFilter === tab.id ? "bg-white font-semibold text-gray-900 shadow-2xs" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterSelect
            label="Sort"
            value={sort}
            onChange={(value) => {
              setSort(value as typeof sort);
              resetPage();
            }}
            options={SORT_OPTIONS}
          />
          <FilterSelect
            label="Audience"
            value={visibilityFilter}
            onChange={(value) => {
              setVisibilityFilter(value as typeof visibilityFilter);
              resetPage();
            }}
            options={[
              { value: "all", label: "Any audience" },
              ...(Object.keys(VISIBILITY_LABELS) as AdminPostVisibility[]).map((value) => ({
                value,
                label: VISIBILITY_LABELS[value],
              })),
            ]}
          />
          <FilterSelect
            label="Content"
            value={mediaFilter}
            onChange={(value) => {
              setMediaFilter(value as typeof mediaFilter);
              resetPage();
            }}
            options={MEDIA_OPTIONS}
          />
          <FilterSelect
            label="Reports"
            value={reportedFilter}
            onChange={(value) => {
              setReportedFilter(value as typeof reportedFilter);
              resetPage();
            }}
            options={REPORTED_OPTIONS}
          />
          <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2 h-9">
            <CalendarDays className="h-3.5 w-3.5 text-gray-400" />
            <input
              type="date"
              aria-label="From date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => {
                setDateFrom(e.target.value);
                resetPage();
              }}
              className="bg-transparent text-xs text-gray-700 outline-none"
            />
            <span className="text-xs text-gray-400">–</span>
            <input
              type="date"
              aria-label="To date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                resetPage();
              }}
              className="bg-transparent text-xs text-gray-700 outline-none"
            />
          </div>
          {(hasAdvancedFilters || typeFilter !== "all" || statusFilter !== "all" || searchInput) && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Bulk bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#04A1B7]/30 bg-teal-50 px-4 py-3 shadow-sm">
          <p className="text-sm font-semibold text-[#038A9D]">
            {selectedIds.length} post{selectedIds.length === 1 ? "" : "s"} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {selectedActiveCount > 0 && (
              <button
                type="button"
                disabled={isBulkWorking}
                onClick={() => setPendingAction({ kind: "hide", ids: selectedPosts.filter((p) => p.status === "active").map((p) => p.id) })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-60 cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide {selectedActiveCount}
              </button>
            )}
            {selectedHiddenCount > 0 && (
              <button
                type="button"
                disabled={isBulkWorking}
                onClick={() => void runBulk("restore", selectedPosts.filter((p) => p.status === "hidden").map((p) => p.id))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore {selectedHiddenCount}
              </button>
            )}
            <button
              type="button"
              disabled={isBulkWorking}
              onClick={() => setPendingAction({ kind: "delete", ids: selectedIds })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete {selectedIds.length}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label="Select all posts on this page"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    disabled={posts.length === 0}
                    className="h-4 w-4 accent-[#04A1B7] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3.5">Post</th>
                <th className="px-4 py-3.5">Author</th>
                <th className="px-4 py-3.5">Audience</th>
                <th className="px-4 py-3.5">Engagement</th>
                <th className="px-4 py-3.5">Reports</th>
                <th className="px-4 py-3.5">Published</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-4 py-4">
                      <div className="h-12 w-full animate-pulse rounded-lg bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-red-500">
                    Failed to load posts.{" "}
                    <button type="button" onClick={() => void refetch()} className="font-semibold underline cursor-pointer">
                      Try again
                    </button>
                  </td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-14 text-center">
                    <FileText className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-700">No posts match these filters</p>
                    <p className="text-xs text-gray-500">Try clearing filters or changing the search.</p>
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <PostRow
                    key={post.id}
                    post={post}
                    selected={selectedIds.includes(post.id)}
                    restoring={restoringId === post.id}
                    dimmed={isFetching}
                    onToggle={() => toggleSelect(post.id)}
                    onView={() => inspector.openPost(post.id)}
                    onHide={() => setPendingAction({ kind: "hide", ids: [post.id] })}
                    onRestore={() => void handleRestore(post)}
                    onDelete={() => setPendingAction({ kind: "delete", ids: [post.id] })}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.total > 0 && (
          <div className="border-t border-gray-100 px-4 py-3">
            <AdminPagination
              pagination={{
                current_page: pagination.current_page || page,
                total: pagination.total,
                total_page: pagination.last_page,
                limit: pagination.per_page || pageSize,
              }}
              onPageChange={(next) => setPage(next)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </div>
        )}
      </div>

      <HidePostModal
        open={pendingAction?.kind === "hide"}
        count={pendingAction?.ids.length ?? 0}
        isSubmitting={isHiding || isBulkWorking}
        onClose={() => setPendingAction(null)}
        onConfirm={(reason, notifyAuthor) => void handleConfirmHide(reason, notifyAuthor)}
      />

      <DeletePostModal
        open={pendingAction?.kind === "delete"}
        count={pendingAction?.ids.length ?? 0}
        isSubmitting={isDeleting || isBulkWorking}
        onClose={() => setPendingAction(null)}
        onConfirm={(reason, notifyAuthor) => void handleConfirmDelete(reason, notifyAuthor)}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-[#04A1B7] cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function PostRow({
  post,
  selected,
  restoring,
  dimmed,
  onToggle,
  onView,
  onHide,
  onRestore,
  onDelete,
}: {
  post: AdminPost;
  selected: boolean;
  restoring: boolean;
  dimmed: boolean;
  onToggle: () => void;
  onView: () => void;
  onHide: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const firstMedia = post.media[0];
  const context = post.industry?.name ?? post.group?.name ?? null;

  return (
    <tr
      className={`align-top transition-colors hover:bg-gray-50/70 ${selected ? "bg-teal-50/40" : ""} ${
        post.status === "hidden" ? "bg-red-50/20" : ""
      } ${dimmed ? "opacity-70" : ""}`}
    >
      <td className="px-4 py-4">
        <input
          type="checkbox"
          aria-label={`Select post ${post.id}`}
          checked={selected}
          onChange={onToggle}
          className="h-4 w-4 accent-[#04A1B7] cursor-pointer"
        />
      </td>
      <td className="px-4 py-4">
        <button type="button" onClick={onView} className="flex max-w-[360px] gap-3 text-left cursor-pointer group">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            {firstMedia?.type === "image" ? (
              <Image src={firstMedia.url} alt="" fill unoptimized className="object-cover" />
            ) : firstMedia?.type === "video" ? (
              <div className="flex h-full w-full items-center justify-center text-gray-400">
                <Video className="h-5 w-5" />
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-gray-300">
                <FileText className="h-5 w-5" />
              </div>
            )}
            {post.media_count > 1 && (
              <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 text-[10px] font-semibold text-white">
                +{post.media_count - 1}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <PostTypeBadge type={post.type} />
              <span className="text-[11px] text-gray-400">#{post.id}</span>
              {post.media_count > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] text-gray-400">
                  <ImageIcon className="h-3 w-3" />
                  {post.media_count}
                </span>
              )}
            </div>
            <p className="mt-1 line-clamp-2 break-words text-sm text-gray-800 group-hover:text-[#04A1B7]">
              {post.excerpt || <span className="italic text-gray-400">Media-only post</span>}
            </p>
            {context && <p className="mt-0.5 truncate text-xs text-gray-500">in {context}</p>}
          </div>
        </button>
      </td>
      <td className="px-4 py-4">
        <div className="flex max-w-[220px] items-center gap-2.5">
          <Avatar src={post.author?.profile_image_url} alt={post.author?.name ?? "Author"} size={32} />
          <div className="min-w-0">
            <AdminUserLink
              userId={post.author?.id}
              className="block max-w-full truncate text-sm font-medium text-gray-900"
            >
              {post.author?.name ?? "Deleted user"}
            </AdminUserLink>
            <p className="truncate text-xs text-gray-500">{post.author?.email ?? post.author?.username ?? "—"}</p>
            {post.author?.is_suspended && (
              <span className="text-[10px] font-semibold text-red-600">Suspended</span>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <VisibilityChip visibility={post.visibility} />
        {post.who_can_comment === "no_one" && (
          <p className="mt-1 text-[11px] text-gray-400">Comments off</p>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-3 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1.5" title={`${post.total_like} likes`}>
            <LikeIcon className="h-3.5 w-3.5" />
            {post.total_like}
          </span>
          <span className="inline-flex items-center gap-1.5" title={`${post.total_comment} comments`}>
            <CommentIcon className="h-3.5 w-3.5" />
            {post.total_comment}
          </span>
        </div>
      </td>
      <td className="px-4 py-4">
        {post.reports_count === 0 ? (
          <span className="text-xs text-gray-400">None</span>
        ) : (
          <div className="text-xs">
            {post.open_reports_count > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                <Flag className="h-3 w-3" />
                {post.open_reports_count} open
              </span>
            ) : (
              <span className="text-gray-500">All resolved</span>
            )}
            <p className="mt-1 text-gray-400">{post.reports_count} total</p>
          </div>
        )}
      </td>
      <td className="px-4 py-4">
        <p className="whitespace-nowrap text-xs text-gray-700">{post.created_at_formatted}</p>
        <p className="text-[11px] text-gray-400">{post.created_at_human}</p>
      </td>
      <td className="px-4 py-4 text-center">
        <PostStatusBadge status={post.status} />
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center justify-end gap-1">
          <IconButton label="View details" onClick={onView} className="hover:bg-cyan-50 hover:text-[#04A1B7]">
            <Eye className="h-4 w-4" />
          </IconButton>
          {post.status === "hidden" ? (
            <IconButton label="Restore post" onClick={onRestore} disabled={restoring} className="hover:bg-emerald-50 hover:text-emerald-600">
              <RotateCcw className={`h-4 w-4 ${restoring ? "animate-spin" : ""}`} />
            </IconButton>
          ) : (
            <IconButton label="Hide post" onClick={onHide} className="hover:bg-amber-50 hover:text-amber-600">
              <EyeOff className="h-4 w-4" />
            </IconButton>
          )}
          <IconButton label="Delete post" onClick={onDelete} className="hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </div>
      </td>
    </tr>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 text-gray-500 transition disabled:opacity-50 cursor-pointer ${className ?? ""}`}
    >
      {children}
    </button>
  );
}

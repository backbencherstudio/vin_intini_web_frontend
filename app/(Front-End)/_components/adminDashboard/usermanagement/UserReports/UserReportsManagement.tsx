"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  type AdminUserReport,
  type ReportAssignmentFilter,
  type ReportParticipantSummary,
  type ReportSortOrder,
  useBulkAdminUserReportsMutation,
  useDeleteAdminUserReportMutation,
  useGetReportModeratorsQuery,
  useGetAdminAppealsQuery,
  useGetAdminUserReportsQuery,
} from "@/feature/slice/admin/reports/adminReportApi";
import { AlertTriangle, CheckCircle2, RefreshCw, Search, ShieldCheck, Trash2, X, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { EntityIcon, MODERATION_ACTION_LABELS, ReportStatusBadge as StatusBadge } from "./ReportUi";
import AppealsQueue from "./AppealsQueue";

const PAGE_SIZE = 20;

const SELECT_CLASS =
  "h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-700 outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15 cursor-pointer";

const ENTITY_TYPE_TABS = [
  { id: "all", label: "All types" },
  { id: "post", label: "Posts" },
  { id: "comment", label: "Comments" },
  { id: "reply", label: "Replies" },
  { id: "job", label: "Jobs" },
  { id: "product", label: "Products" },
  { id: "publication", label: "Publications" },
  { id: "user", label: "Profiles" },
  { id: "industry", label: "Companies" },
  { id: "group", label: "Groups" },
  { id: "message", label: "Direct Chats" },
  { id: "industry_message", label: "Company Chats" },
] as const;

const REASON_OPTIONS = [
  { value: "all", label: "All reasons" },
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "inappropriate", label: "Inappropriate" },
  { value: "scam", label: "Fraud / Scam" },
  { value: "impersonation", label: "Impersonation" },
  { value: "misinformation", label: "Misleading Info" },
  { value: "copyright", label: "Copyright / Plagiarism" },
  { value: "hate_speech", label: "Hate Speech" },
  { value: "other", label: "Other" },
];

export default function UserReportsManagement() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("open");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [reasonFilter, setReasonFilter] = useState<string>("all");
  const [assignedFilter, setAssignedFilter] = useState<ReportAssignmentFilter>("all");
  const [sortOrder, setSortOrder] = useState<ReportSortOrder>("newest");
  const [rawSelectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const inspector = useAdminInspector();
  const [confirmDeleteReport, setConfirmDeleteReport] =
    useState<AdminUserReport | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminUserReportsQuery({
      search: debouncedSearch || undefined,
      status: statusFilter === "all" ? undefined : statusFilter,
      reportable_type: typeFilter === "all" ? undefined : typeFilter,
      reason: reasonFilter === "all" ? undefined : reasonFilter,
      assigned: assignedFilter === "all" ? undefined : assignedFilter,
      sort: sortOrder,
      page,
      per_page: pageSize,
    });

  const [deleteReport, { isLoading: isDeleting }] =
    useDeleteAdminUserReportMutation();

  const reports = useMemo(() => data?.data ?? [], [data]);
  // Selections only make sense for rows currently on screen.
  const selectedIds = rawSelectedIds.filter((id) => reports.some((report) => report.id === id));
  const allOnPageSelected = reports.length > 0 && reports.every((report) => selectedIds.includes(report.id));
  const toggleSelect = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  const toggleSelectAll = () => setSelectedIds(allOnPageSelected ? [] : reports.map((report) => report.id));
  const pagination = data?.pagination;
  const totalReports = pagination?.total ?? reports.length;
  const totalPages = pagination?.last_page ?? 1;
  // Deciding or archiving the last row of the last page shrinks the queue: step back to a page that exists.
  if (pagination && !isFetching && page > Math.max(1, pagination.last_page)) {
    setPage(Math.max(1, pagination.last_page));
  }
  const summary = data?.summary ?? {
    total_reports: 0,
    pending_reports: 0,
    reviewed_reports: 0,
    resolved_reports: 0,
    dismissed_reports: 0,
    today_reports: 0,
    by_type: {},
  };

  const [view, setView] = useState<"reports" | "appeals">("reports");

  // Deep links from the admin bell: ?report=123 opens that report, ?tab=appeals opens the Appeals tab.
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const linkedReportId = Number(searchParams.get("report")) || null;
  const linkedTab = searchParams.get("tab");
  const linkKey = linkedReportId || linkedTab === "appeals" ? `${linkedReportId ?? ""}|${linkedTab ?? ""}` : null;
  const [handledLink, setHandledLink] = useState<string | null>(null);
  if (linkKey !== handledLink) {
    setHandledLink(linkKey);
    if (linkKey) {
      setView(linkedReportId ? "reports" : "appeals");
    }
  }
  useEffect(() => {
    if (!linkKey) return;
    if (linkedReportId) {
      inspector.openReport(linkedReportId);
    }
    // Consume the link so a refresh or Back does not reopen it.
    router.replace(pathname, { scroll: false });
  }, [linkKey, linkedReportId, inspector, router, pathname]);
  const { data: appealsData } = useGetAdminAppealsQuery({ status: "pending", per_page: 1 });
  const appealsPending = appealsData?.summary.pending ?? 0;

  const openCount =
    summary.open_reports ?? summary.pending_reports + summary.reviewed_reports;

  // Full review and every moderation decision live in the shared inspector panel.
  const handleOpenReview = (report: AdminUserReport) => inspector.openReport(report.id);

  const statusTabs = [
    { id: "open", label: "Needs decision", count: openCount, hint: "New and in-review reports — everything still waiting for a moderator's decision." },
    { id: "pending", label: "New", count: summary.pending_reports, hint: "Reports nobody has looked at yet." },
    { id: "reviewed", label: "In review", count: summary.reviewed_reports, hint: "Reports a moderator marked as being looked at, still without a decision." },
    { id: "resolved", label: "Resolved", count: summary.resolved_reports, hint: "Reports where a violation was confirmed (with or without action)." },
    { id: "dismissed", label: "Dismissed", count: summary.dismissed_reports, hint: "Reports closed because nothing broke the rules." },
    { id: "all", label: "All", count: summary.total_reports, hint: "Every report, newest first by default." },
  ];

  const handleConfirmDelete = async () => {
    if (!confirmDeleteReport) return;
    try {
      await deleteReport(confirmDeleteReport.id).unwrap();
      toast.success("Report deleted.");
      setConfirmDeleteReport(null);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Could not delete report.");
    }
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 md:text-2xl">Trust & Safety Reports</h1>
          <p className="mt-1 text-sm text-gray-500">
            What members reported across the platform. Open a report to review it and decide.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition hover:border-[#04A1B7]/40 hover:text-[#04A1B7] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div role="tablist" className="flex items-center gap-1 border-b border-gray-200">
        {(
          [
            { id: "reports", label: "Reports", count: openCount },
            { id: "appeals", label: "Appeals", count: appealsPending },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            onClick={() => setView(tab.id)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
              view === tab.id ? "border-[#04A1B7] text-[#04A1B7]" : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className="rounded-full bg-gray-100 px-1.5 text-[11px] font-semibold tabular-nums text-gray-700">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {view === "appeals" ? (
        <AppealsQueue />
      ) : (
      <>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {/* Status: "Needs decision" is New + In review — everything still waiting for a moderator. */}
        <div role="tablist" aria-label="Report status" className="flex items-center gap-1 overflow-x-auto border-b border-gray-200 px-3">
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={tab.hint}
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm transition cursor-pointer ${
                  active ? "border-[#04A1B7] font-semibold text-gray-900" : "border-transparent font-medium text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}
                <span className={`text-xs tabular-nums ${active ? "text-gray-700" : "text-gray-400"}`}>
                  {isLoading ? "–" : tab.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        <p className="px-4 pt-3 text-xs text-gray-500">{statusTabs.find((tab) => tab.id === statusFilter)?.hint}</p>

        {/* Toolbar */}
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by member, reason or note"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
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

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by content type"
              className={SELECT_CLASS}
            >
              {ENTITY_TYPE_TABS.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label} ({tab.id === "all" ? summary.total_reports : Number(summary.by_type?.[tab.id] ?? 0)})
                </option>
              ))}
            </select>

            <select
              value={reasonFilter}
              onChange={(e) => {
                setReasonFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by reason"
              className={SELECT_CLASS}
            >
              {REASON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <AssignmentFilter
              value={assignedFilter}
              mine={summary.assigned_to_me_open ?? 0}
              unassigned={summary.unassigned_open ?? 0}
              onChange={(value) => {
                setAssignedFilter(value);
                setPage(1);
              }}
            />

            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value as ReportSortOrder);
                setPage(1);
              }}
              aria-label="Sort reports"
              className={SELECT_CLASS}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">High priority first</option>
            </select>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="px-3 pb-3">
            <BulkActionBar ids={selectedIds} onDone={() => setSelectedIds([])} />
          </div>
        )}

        {/* Reports table */}
        <div className="overflow-x-auto border-t border-gray-200">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs font-medium text-gray-500">
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all reports on this page"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    disabled={reports.length === 0}
                    className="h-4 w-4 cursor-pointer accent-[#04A1B7]"
                  />
                </th>
                <th className="px-3 py-2.5 font-medium">Reported item</th>
                <th className="px-3 py-2.5 font-medium">Reason</th>
                <th className="px-3 py-2.5 font-medium">Owner</th>
                <th className="px-3 py-2.5 font-medium">Reported by</th>
                <th className="px-3 py-2.5 font-medium">Submitted</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 py-3">
                      <div className="h-9 w-full animate-pulse rounded-md bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-gray-600">
                    Could not load reports.{" "}
                    <button type="button" onClick={() => void refetch()} className="font-semibold text-[#04A1B7] hover:underline cursor-pointer">
                      Try again
                    </button>
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <ShieldCheck className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-700">
                      {statusFilter === "open" ? "Nothing needs a decision right now" : "No reports match these filters"}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {statusFilter === "open" ? "New reports from members will appear here." : "Try another status, type or reason."}
                    </p>
                  </td>
                </tr>
              ) : (
                reports.map((row) => {
                  const selected = selectedIds.includes(row.id);
                  const onTarget = Number(row.total_reports_on_target ?? 1);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleOpenReview(row)}
                      className={`cursor-pointer transition-colors hover:bg-gray-50 ${selected ? "bg-gray-50" : ""}`}
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select report #${row.id}`}
                          checked={selected}
                          onChange={() => toggleSelect(row.id)}
                          className="h-4 w-4 cursor-pointer accent-[#04A1B7]"
                        />
                      </td>

                      <td className="max-w-[260px] px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                            <EntityIcon type={row.reportable_type} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900">
                              {row.target_preview?.title || `${row.reportable_label} #${row.reportable_id ?? row.id}`}
                            </p>
                            <p className="truncate text-xs text-gray-500">
                              {row.reportable_label}
                              {row.target_preview?.is_removed ? " · Removed" : ""}
                              {onTarget > 1 ? ` · ${onTarget} reports on this item` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-[220px] px-3 py-3">
                        <p className="truncate text-gray-800">{row.reason_label || row.reason}</p>
                        {row.is_high_priority ? (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-red-600">
                            <AlertTriangle className="h-3 w-3" />
                            High priority
                          </p>
                        ) : row.details ? (
                          <p className="truncate text-xs text-gray-500">{row.details}</p>
                        ) : null}
                      </td>

                      <td className="px-3 py-3">
                        <PersonText person={row.reported_user} />
                      </td>

                      <td className="px-3 py-3">
                        <PersonText person={row.reporter} />
                      </td>

                      <td className="whitespace-nowrap px-3 py-3" title={row.created_at_formatted || undefined}>
                        <p className="text-gray-700">{row.created_at_human || row.created_at_formatted || "—"}</p>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        <StatusBadge status={row.status} />
                        {row.moderation_action && MODERATION_ACTION_LABELS[row.moderation_action] ? (
                          <p className="mt-0.5 text-xs text-gray-500">{MODERATION_ACTION_LABELS[row.moderation_action]}</p>
                        ) : row.assignee ? (
                          <p className="mt-0.5 text-xs text-gray-500">{row.assignee.name}</p>
                        ) : null}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenReview(row)}
                            className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-50 cursor-pointer"
                          >
                            Review
                          </button>
                          {row.status === "pending" || row.status === "reviewed" ? (
                            // Open reports must be decided first; archiving is only for closed ones.
                            <span className="inline-block h-7 w-7" aria-hidden="true" />
                          ) : (
                            <button
                              type="button"
                              title="Archive report"
                              aria-label={`Archive report #${row.id}`}
                              onClick={() => setConfirmDeleteReport(row)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-4 py-3">
          <AdminPagination
            pagination={{
              current_page: pagination?.current_page || page,
              total: totalReports,
              total_page: totalPages,
              limit: pagination?.per_page || pageSize,
            }}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
          />
        </div>
      </div>

      </>
      )}

      {/* Archive Report Confirmation Modal */}
      <CustomModal
        open={Boolean(confirmDeleteReport)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteReport(null);
        }}
        title="Archive this report?"
        size="xsm"
      >
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            Report{" "}
            <span className="font-semibold text-gray-900">
              #{confirmDeleteReport?.id}
            </span>{" "}
            will be removed from the queue. It stays in the moderation archive and audit log, and its
            decision is not changed.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteReport(null)}
              className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void handleConfirmDelete()}
              className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? "Archiving…" : "Archive report"}
            </button>
          </div>
        </div>
      </CustomModal>
    </div>
  );
}

/** Name (opens the admin quick view) and email of a report participant, as plain text. */
function PersonText({ person }: { person: ReportParticipantSummary | null }) {
  const { openUser } = useAdminInspector();

  if (!person) {
    return <span className="text-xs text-gray-400">Not available</span>;
  }

  return (
    <div className="min-w-0 max-w-[190px]">
      <button
        type="button"
        title="View user details"
        onClick={(e) => {
          e.stopPropagation();
          openUser(person.id);
        }}
        className="block max-w-full truncate text-left font-medium text-gray-900 hover:text-[#04A1B7] hover:underline cursor-pointer"
      >
        {person.name || "Unnamed user"}
      </button>
      <p className="truncate text-xs text-gray-500">
        {person.is_suspended ? <span className="font-medium text-red-600">Suspended · </span> : null}
        {person.is_deleted ? <span className="font-medium text-gray-600">Deleted · </span> : null}
        {person.email || `@${person.username || person.id}`}
      </p>
    </div>
  );
}

function AssignmentFilter({
  value,
  mine,
  unassigned,
  onChange,
}: {
  value: ReportAssignmentFilter;
  mine: number;
  unassigned: number;
  onChange: (value: ReportAssignmentFilter) => void;
}) {
  const { data } = useGetReportModeratorsQuery();
  const moderators = data?.data ?? [];

  // With a single moderator there is nobody to split the work with.
  if (moderators.length <= 1 && value === "all") {
    return null;
  }

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as ReportAssignmentFilter)}
      aria-label="Filter by assigned moderator"
      className={SELECT_CLASS}
    >
      <option value="all">Any moderator</option>
      <option value="me">Assigned to me{mine > 0 ? ` (${mine} open)` : ""}</option>
      <option value="unassigned">Unassigned{unassigned > 0 ? ` (${unassigned} open)` : ""}</option>
      {moderators.length > 1 &&
        moderators.map((moderator) => (
          <option key={moderator.id} value={String(moderator.id)}>
            {moderator.name}
          </option>
        ))}
    </select>
  );
}

/**
 * Decide or assign many reports at once. Bulk decisions never remove content
 * or suspend anyone — those need a look at each item — and every reporter is
 * still told the outcome. Already-decided reports are skipped.
 */
function BulkActionBar({ ids, onDone }: { ids: number[]; onDone: () => void }) {
  const [pending, setPending] = useState<"resolve" | "dismiss" | null>(null);
  const [note, setNote] = useState("");
  const [bulk, { isLoading }] = useBulkAdminUserReportsMutation();
  const { data: moderatorsData } = useGetReportModeratorsQuery();
  const moderators = moderatorsData?.data ?? [];

  const run = async (body: Parameters<typeof bulk>[0]) => {
    try {
      const res = await bulk(body).unwrap();
      toast.success(res.message);
      setPending(null);
      setNote("");
      onDone();
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || "Bulk action failed.");
    }
  };

  return (
    <div className="rounded-xl border border-[#04A1B7]/30 bg-[#04A1B7]/5 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-gray-900">
          {ids.length} report{ids.length === 1 ? "" : "s"} selected
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Assign selected reports"
            disabled={isLoading}
            value=""
            onChange={(e) => {
              const value = e.target.value;
              if (value === "") return;
              void run({ ids, action: "assign", assignee_id: value === "none" ? null : Number(value) });
            }}
            className="h-8 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 outline-none focus:border-[#04A1B7] cursor-pointer"
          >
            <option value="">Assign to…</option>
            {moderators.map((moderator) => (
              <option key={moderator.id} value={String(moderator.id)}>
                {moderator.name}
              </option>
            ))}
            <option value="none">Remove assignment</option>
          </select>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => setPending("resolve")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#038A9D] hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => setPending("dismiss")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" /> Dismiss
          </button>
          <button
            type="button"
            onClick={onDone}
            className="rounded-lg px-2 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 cursor-pointer"
          >
            Clear selection
          </button>
        </div>
      </div>

      {pending && (
        <div className="mt-3 rounded-lg border border-gray-200 bg-white p-3">
          <p className="text-xs font-semibold text-gray-800">
            {pending === "dismiss"
              ? `Dismiss ${ids.length} report${ids.length === 1 ? "" : "s"}: no violation found.`
              : `Resolve ${ids.length} report${ids.length === 1 ? "" : "s"} without removing anything.`}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Each reporter is told the outcome. Nothing is taken down and nobody is suspended — open a report on its own for that.
            Reports that were already decided are left unchanged.
          </p>
          <textarea
            rows={2}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Internal note (optional, not shown to members)"
            className="mt-2 w-full rounded-md border border-gray-200 p-2 text-sm outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setPending(null)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void run({ ids, action: pending, admin_note: note.trim() || undefined })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer ${
                pending === "dismiss" ? "bg-gray-700 hover:bg-gray-800" : "bg-[#04A1B7] hover:bg-[#038A9D]"
              }`}
            >
              {isLoading ? "Saving…" : pending === "dismiss" ? "Dismiss reports" : "Resolve reports"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

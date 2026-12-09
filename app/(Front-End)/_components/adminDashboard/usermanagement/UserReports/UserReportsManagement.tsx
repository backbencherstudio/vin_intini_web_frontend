"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  type AdminUserReport,
  type ReportAssignmentFilter,
  type UserReportStatus,
  useBulkAdminUserReportsMutation,
  useDeleteAdminUserReportMutation,
  useGetReportModeratorsQuery,
  useGetAdminAppealsQuery,
  useGetAdminUserReportsQuery,
  useUpdateAdminUserReportStatusMutation,
} from "@/feature/slice/admin/reports/adminReportApi";
import { AlertTriangle, Ban, CheckCircle2, Clock, Eye, Flag, MessageSquareText, RefreshCw, Search, ShieldAlert, ShieldCheck, Trash2, UserCheck, X, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  EntityTypeBadge,
  MODERATION_ACTION_LABELS,
  ParticipantCell,
  PriorityBadge,
  ReasonBadge,
  ReportStatusBadge as StatusBadge,
  TargetPreviewCard,
} from "./ReportUi";
import AppealsQueue from "./AppealsQueue";

const PAGE_SIZE = 20;

const ENTITY_TYPE_TABS = [
  { id: "all", label: "All Types" },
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
  { value: "all", label: "All Reasons" },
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
      page,
      per_page: pageSize,
    });

  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateAdminUserReportStatusMutation();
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
  const { data: appealsData } = useGetAdminAppealsQuery({ status: "pending", per_page: 1 });
  const appealsPending = appealsData?.summary.pending ?? 0;

  const openCount =
    summary.open_reports ?? summary.pending_reports + summary.reviewed_reports;

  // Full review and every moderation decision live in the shared inspector panel.
  const handleOpenReview = (report: AdminUserReport) => inspector.openReport(report.id);

  const handleModerationUpdate = async (id: number, status: UserReportStatus) => {
    try {
      const res = await updateStatus({ id, status }).unwrap();
      toast.success(res?.message || `Report marked as ${status}.`);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Failed to update report.");
    }
  };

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
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl">
              Trust & Safety Reports
            </h1>
            {openCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {openCount} need a decision
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Central moderation queue for reported posts, comments, groups, jobs, products,
            publications, profiles, companies, and chat messages.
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
              <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {view === "appeals" ? (
        <AppealsQueue />
      ) : (
      <>
      {/* Interactive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("open");
            setPage(1);
          }}
          className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
            statusFilter === "open"
              ? "border-amber-300 bg-amber-50/40 ring-2 ring-amber-200"
              : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Needs Decision
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {isLoading ? "…" : openCount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {summary.pending_reports} new · {summary.reviewed_reports} in review · oldest first
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Flag className="h-5 w-5" />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("reviewed");
            setPage(1);
          }}
          className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
            statusFilter === "reviewed"
              ? "border-blue-300 bg-blue-50/40 ring-2 ring-blue-200"
              : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Under Review
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-600">
                {isLoading ? "…" : summary.reviewed_reports.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Inspected by moderators
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("resolved");
            setPage(1);
          }}
          className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
            statusFilter === "resolved"
              ? "border-[#04A1B7] bg-teal-50/40 ring-2 ring-[#04A1B7]/25"
              : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Resolved
              </p>
              <p className="mt-2 text-2xl font-bold text-[#04A1B7]">
                {isLoading ? "…" : summary.resolved_reports.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">Actioned & closed</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#04A1B7]">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setPage(1);
          }}
          className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
            statusFilter === "all"
              ? "border-gray-400 bg-gray-50/60 ring-2 ring-gray-200"
              : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Total Reports
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {isLoading ? "…" : summary.total_reports.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {summary.today_reports} submitted today
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
        </button>
      </div>

      {/* Entity Type Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {ENTITY_TYPE_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? summary.total_reports
              : Number(summary.by_type?.[tab.id] ?? 0);
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTypeFilter(tab.id);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "border-[#04A1B7] bg-[#04A1B7] text-white shadow-2xs"
                  : "border-gray-200 bg-white text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search reported user, reporter, entity type, reason, or notes..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50/60 pl-9 pr-9 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#04A1B7] focus:bg-white focus:ring-2 focus:ring-[#04A1B7]/15"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-1 overflow-x-auto">
            {(
              [
                { id: "open", label: "Open", count: openCount },
                { id: "pending", label: "Pending" },
                { id: "reviewed", label: "Reviewed" },
                { id: "resolved", label: "Resolved" },
                { id: "dismissed", label: "Dismissed" },
                { id: "all", label: "All" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-[#04A1B7] text-white shadow-2xs font-semibold"
                    : "text-gray-600 hover:bg-white hover:text-gray-900"
                }`}
              >
                <span>{tab.label}</span>
                {"count" in tab && tab.count > 0 && (
                  <span className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${statusFilter === tab.id ? "bg-white/25 text-white" : "bg-amber-500 text-white"}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <select
            value={reasonFilter}
            onChange={(e) => {
              setReasonFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by reason"
            className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-[#04A1B7]"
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
        </div>
      </div>

      {selectedIds.length > 0 && (
        <BulkActionBar ids={selectedIds} onDone={() => setSelectedIds([])} />
      )}

      {/* Reports Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    aria-label="Select all reports on this page"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    disabled={reports.length === 0}
                    className="h-4 w-4 cursor-pointer accent-[#04A1B7]"
                  />
                </th>
                <th className="px-4 py-3.5 w-14">SL</th>
                <th className="px-4 py-3.5">Reported Target</th>
                <th className="px-4 py-3.5">Owner / Account</th>
                <th className="px-4 py-3.5">Reporter</th>
                <th className="px-4 py-3.5">Reason & Details</th>
                <th className="px-4 py-3.5">Submitted</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-4 py-4">
                      <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-12 text-center text-sm text-red-500"
                  >
                    Could not load safety reports. Please try refreshing.
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-gray-400">
                      <ShieldCheck className="h-10 w-10 text-teal-500/60" />
                      <p className="text-sm font-semibold text-gray-700">
                        No reports match this filter
                      </p>
                      <p className="text-xs text-gray-500">
                        Reports submitted across posts, jobs, products,
                        publications, profiles, and messages appear here.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                reports.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => handleOpenReview(row)}
                    className={`cursor-pointer transition-colors hover:bg-gray-50/80 ${
                      selectedIds.includes(row.id) ? "bg-[#04A1B7]/5" : row.status === "pending" ? "bg-amber-50/15" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select report #${row.id}`}
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleSelect(row.id)}
                        className="h-4 w-4 cursor-pointer accent-[#04A1B7]"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-gray-500">
                      {row.sl_no}
                    </td>

                    <td className="px-4 py-3.5 max-w-[240px]">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <EntityTypeBadge
                          type={row.reportable_type}
                          label={row.reportable_label}
                        />
                        {row.target_preview?.is_removed && (
                          <span className="inline-flex items-center rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                            Removed
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs font-semibold text-gray-900">
                        {row.target_preview?.title ||
                          `${row.reportable_label} #${row.reportable_id ?? row.id}`}
                      </p>
                      {Number(row.total_reports_on_target ?? 1) > 1 && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {row.total_reports_on_target} reports on item
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <ParticipantCell
                        person={row.reported_user}
                        extra={
                          row.total_reports_against > 1 ? (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {row.total_reports_against} on account
                            </span>
                          ) : null
                        }
                      />
                    </td>

                    <td className="px-4 py-3.5">
                      <ParticipantCell
                        person={row.reporter}
                        extra={
                          row.is_blocked_by_reporter ? (
                            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-gray-500">
                              <Ban className="h-2.5 w-2.5 text-red-500" />
                              Blocked by reporter
                            </span>
                          ) : null
                        }
                      />
                    </td>

                    <td className="px-4 py-3.5 max-w-[240px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {row.is_high_priority && <PriorityBadge />}
                        <ReasonBadge
                          reason={row.reason}
                          label={row.reason_label}
                        />
                        {(row.conversation_id ||
                          row.industry_conversation_id) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                            <MessageSquareText className="h-2.5 w-2.5" />
                            Chat log
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-gray-600">
                        {row.details || (
                          <span className="italic text-gray-400">
                            No extra details provided
                          </span>
                        )}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="text-xs font-medium text-gray-700">
                        {row.created_at_formatted || "—"}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {row.created_at_human}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <StatusBadge status={row.status} />
                      {row.moderation_action &&
                        MODERATION_ACTION_LABELS[row.moderation_action] && (
                          <p className="mt-1 text-[10px] font-medium text-gray-500">
                            {MODERATION_ACTION_LABELS[row.moderation_action]}
                          </p>
                        )}
                      {row.assignee && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-gray-500" title="Assigned moderator">
                          <UserCheck className="h-2.5 w-2.5" />
                          {row.assignee.name}
                        </p>
                      )}
                    </td>

                    <td
                      className="px-4 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Inspect report & evidence"
                          onClick={() => handleOpenReview(row)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-[#04A1B7] hover:bg-[#04A1B7]/10 hover:text-[#04A1B7] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Mark as resolved"
                          disabled={
                            isUpdatingStatus || row.status === "resolved"
                          }
                          onClick={() =>
                            void handleModerationUpdate(row.id, "resolved")
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-[#04A1B7] disabled:opacity-40 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Archive report"
                          onClick={() => setConfirmDeleteReport(row)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-5 py-3.5">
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
            will be removed from the queue. It stays in the moderation archive and audit log — use this for
            duplicates or test reports, not to decide a report.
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

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as ReportAssignmentFilter)}
      aria-label="Filter by assigned moderator"
      className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-[#04A1B7]"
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

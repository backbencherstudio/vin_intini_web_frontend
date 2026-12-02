"use client";

import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  type AdminUserReport,
  type ModerationActionType,
  type ReportParticipantSummary,
  type ReportTargetPreview,
  type UserReportStatus,
  useDeleteAdminUserReportMutation,
  useGetAdminUserReportDetailsQuery,
  useGetAdminUserReportsQuery,
  useUpdateAdminUserReportNoteMutation,
  useUpdateAdminUserReportStatusMutation,
} from "@/feature/slice/admin/reports/adminReportApi";
import { useToggleUserSuspendMutation } from "@/feature/slice/admin/user-management/userApi";
import emptyImage from "@/public/empty_user.jpg";
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  MessageSquareText,
  MessageSquareWarning,
  Package,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const PAGE_SIZE = 20;

const ENTITY_TYPE_TABS = [
  { id: "all", label: "All Types" },
  { id: "post", label: "Posts" },
  { id: "job", label: "Jobs" },
  { id: "product", label: "Products" },
  { id: "publication", label: "Publications" },
  { id: "user", label: "Profiles" },
  { id: "industry", label: "Companies" },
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

const REASON_BADGE_MAP: Record<string, string> = {
  harassment: "bg-red-50 text-red-700 border-red-200",
  scam: "bg-rose-50 text-rose-700 border-rose-200",
  impersonation: "bg-purple-50 text-purple-700 border-purple-200",
  inappropriate: "bg-orange-50 text-orange-700 border-orange-200",
  misinformation: "bg-indigo-50 text-indigo-700 border-indigo-200",
  copyright: "bg-sky-50 text-sky-700 border-sky-200",
  hate_speech: "bg-red-100 text-red-800 border-red-300",
  spam: "bg-amber-50 text-amber-700 border-amber-200",
  other: "bg-slate-100 text-slate-700 border-slate-200",
};

const ENTITY_STYLE_MAP: Record<
  string,
  {
    badge: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  user: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: UserRound,
  },
  post: {
    badge: "bg-cyan-50 text-[#038A9D] border-cyan-200",
    Icon: FileText,
  },
  job: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    Icon: Briefcase,
  },
  product: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: Package,
  },
  publication: {
    badge: "bg-violet-50 text-violet-700 border-violet-200",
    Icon: BookOpen,
  },
  industry: {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: Building2,
  },
  message: {
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    Icon: MessageSquareWarning,
  },
  industry_message: {
    badge: "bg-orange-50 text-orange-700 border-orange-200",
    Icon: MessageSquareWarning,
  },
};

const MODERATION_ACTION_LABELS: Record<string, string> = {
  remove_content: "Content Removed",
  suspend_owner: "Owner Suspended",
  remove_content_and_suspend_owner: "Content Removed & Owner Suspended",
};

function StatusBadge({ status }: { status: UserReportStatus }) {
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Pending
      </span>
    );
  }
  if (status === "reviewed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
        <Clock className="h-3 w-3" />
        Reviewed
      </span>
    );
  }
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#038A9D]">
        <CheckCircle2 className="h-3 w-3" />
        Resolved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
      <XCircle className="h-3 w-3" />
      Dismissed
    </span>
  );
}

function ReasonBadge({ reason, label }: { reason: string; label: string }) {
  const colorClass = REASON_BADGE_MAP[reason] || REASON_BADGE_MAP.other;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${colorClass}`}
    >
      {label || reason}
    </span>
  );
}

function EntityTypeBadge({ type, label }: { type: string; label: string }) {
  const cfg = ENTITY_STYLE_MAP[type] || ENTITY_STYLE_MAP.user;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${cfg.badge}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{label || type}</span>
    </span>
  );
}

function ParticipantCell({
  person,
  extra,
}: {
  person: ReportParticipantSummary | null;
  extra?: React.ReactNode;
}) {
  if (!person) {
    return (
      <span className="text-xs italic text-gray-400">
        Unavailable / No Owner
      </span>
    );
  }

  const profileSlug = person.username || person.id;

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
        <Image
          src={person.profile_image_url || emptyImage}
          alt={person.name || "User"}
          width={36}
          height={36}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Link
            href={`/mu/profile/${profileSlug}`}
            target="_blank"
            onClick={(e) => e.stopPropagation()}
            className="truncate text-sm font-semibold text-gray-900 hover:text-[#04A1B7] transition-colors max-w-[160px]"
          >
            {person.name || "Unnamed User"}
          </Link>
          {person.is_suspended && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
              Suspended
            </span>
          )}
        </div>
        <p className="truncate text-xs text-gray-500 max-w-[185px]">
          {person.email || `@${person.username || person.id}`}
        </p>
        {extra}
      </div>
    </div>
  );
}

function TargetPreviewCard({
  preview,
  compact = false,
}: {
  preview?: ReportTargetPreview | null;
  compact?: boolean;
}) {
  if (!preview) return null;

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-slate-50/70 ${
        compact ? "p-2.5" : "p-3.5"
      }`}
    >
      <div className="flex items-start gap-3">
        {preview.image_url && (
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <Image
              src={preview.image_url}
              alt={preview.title}
              width={48}
              height={48}
              unoptimized
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <EntityTypeBadge type={preview.type} label={preview.type_label} />
            {preview.is_removed && (
              <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                Removed / Inactive
              </span>
            )}
            {preview.status && !preview.is_removed && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium capitalize text-slate-600">
                {preview.status}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-900 line-clamp-1">
            {preview.title}
          </p>
          {preview.subtitle && (
            <p className="text-xs text-slate-500 line-clamp-1">
              {preview.subtitle}
            </p>
          )}
          {preview.excerpt && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700 line-clamp-3 whitespace-pre-wrap">
              {preview.excerpt}
            </p>
          )}
        </div>
        {preview.public_url && !preview.is_removed && (
          <Link
            href={preview.public_url}
            target="_blank"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#04A1B7] hover:border-[#04A1B7] transition-colors"
          >
            <span>Open</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function UserReportsManagement() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [reasonFilter, setReasonFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [noteInput, setNoteInput] = useState("");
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
      page,
      per_page: pageSize,
    });

  const { data: detailData, isFetching: isLoadingDetail } =
    useGetAdminUserReportDetailsQuery(selectedReportId as number, {
      skip: selectedReportId === null,
    });

  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateAdminUserReportStatusMutation();
  const [updateNote, { isLoading: isSavingNote }] =
    useUpdateAdminUserReportNoteMutation();
  const [deleteReport, { isLoading: isDeleting }] =
    useDeleteAdminUserReportMutation();
  const [toggleSuspend, { isLoading: isTogglingSuspend }] =
    useToggleUserSuspendMutation();

  const reports = data?.data ?? [];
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

  const activeDetail =
    detailData?.data && detailData.data.id === selectedReportId
      ? detailData.data
      : reports.find((item) => item.id === selectedReportId) ?? null;

  const handleOpenReview = (report: AdminUserReport) => {
    setSelectedReportId(report.id);
    setNoteInput(report.admin_note || "");
  };

  const handleModerationUpdate = async (
    id: number,
    status: UserReportStatus,
    options?: {
      suspendUser?: boolean;
      moderationAction?: ModerationActionType;
      includeNote?: boolean;
    },
  ) => {
    try {
      const res = await updateStatus({
        id,
        status,
        admin_note: options?.includeNote ? noteInput.trim() : undefined,
        suspend_user: options?.suspendUser,
        moderation_action: options?.moderationAction,
      }).unwrap();
      toast.success(res?.message || `Report marked as ${status}.`);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Failed to update report.");
    }
  };

  const handleSaveNote = async () => {
    if (!activeDetail) return;
    try {
      await updateNote({
        id: activeDetail.id,
        admin_note: noteInput.trim(),
      }).unwrap();
      toast.success("Moderation note saved.");
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Failed to save note.");
    }
  };

  const handleToggleAccountSuspension = async (
    person: ReportParticipantSummary,
  ) => {
    const nextSuspended = !person.is_suspended;
    try {
      const res = await toggleSuspend({
        userId: person.id,
        is_suspended: nextSuspended,
      }).unwrap();
      toast.success(
        res?.message ||
          (nextSuspended ? "User suspended." : "User unsuspended."),
      );
      void refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Could not update user status.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteReport) return;
    try {
      await deleteReport(confirmDeleteReport.id).unwrap();
      toast.success("Report deleted.");
      if (selectedReportId === confirmDeleteReport.id) {
        setSelectedReportId(null);
      }
      setConfirmDeleteReport(null);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message || "Could not delete report.");
    }
  };

  const canRemoveTarget = Boolean(
    activeDetail &&
      activeDetail.reportable_type !== "user" &&
      !activeDetail.target_preview?.is_removed,
  );

  const canSuspendOwner = Boolean(
    activeDetail?.reported_user &&
      !activeDetail.reported_user.is_suspended &&
      !activeDetail.reported_user.is_deleted,
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl">
              Trust & Safety Reports
            </h1>
            {summary.pending_reports > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {summary.pending_reports} pending
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Central moderation queue for reported posts, jobs, products,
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

      {/* Interactive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("pending");
            setPage(1);
          }}
          className={`text-left rounded-xl border p-5 shadow-2xs transition-all hover:shadow-md cursor-pointer ${
            statusFilter === "pending"
              ? "border-amber-300 bg-amber-50/40 ring-2 ring-amber-200"
              : "border-gray-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Pending Review
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {isLoading ? "…" : summary.pending_reports.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Awaiting moderator triage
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
                { id: "all", label: "All" },
                {
                  id: "pending",
                  label: "Pending",
                  count: summary.pending_reports,
                },
                { id: "reviewed", label: "Reviewed" },
                { id: "resolved", label: "Resolved" },
                { id: "dismissed", label: "Dismissed" },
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
                    ? "bg-white text-gray-900 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <span>{tab.label}</span>
                {"count" in tab && tab.count > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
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
        </div>
      </div>

      {/* Reports Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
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
                    <td colSpan={8} className="px-4 py-4">
                      <div className="h-10 w-full animate-pulse rounded-lg bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center text-sm text-red-500"
                  >
                    Could not load safety reports. Please try refreshing.
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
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
                      row.status === "pending" ? "bg-amber-50/15" : ""
                    }`}
                  >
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
                          title="Delete report"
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

      {/* Report Review & Moderation Modal */}
      <CustomModal
        open={Boolean(activeDetail)}
        onOpenChange={(open) => {
          if (!open) setSelectedReportId(null);
        }}
        title={
          activeDetail
            ? `Report #${activeDetail.id} · ${activeDetail.reportable_label || "Review"}`
            : "Report Review"
        }
        size="lg"
        className="!py-4 md:!py-5"
      >
        {activeDetail && (
          <div className="flex flex-col text-sm">
            <div className="max-h-[calc(88vh-155px)] space-y-3 overflow-y-auto pr-1 pt-1 custom-scrollbar">
              {/* Top Status & Reason Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <EntityTypeBadge
                    type={activeDetail.reportable_type}
                    label={activeDetail.reportable_label}
                  />
                  <ReasonBadge
                    reason={activeDetail.reason}
                    label={activeDetail.reason_label}
                  />
                  <StatusBadge status={activeDetail.status} />
                  {activeDetail.moderation_action &&
                    MODERATION_ACTION_LABELS[activeDetail.moderation_action] && (
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {
                          MODERATION_ACTION_LABELS[
                            activeDetail.moderation_action
                          ]
                        }
                      </span>
                    )}
                  {Number(activeDetail.total_reports_on_target ?? 1) > 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      {activeDetail.total_reports_on_target} reports on this item
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-500">
                  Submitted {activeDetail.created_at_formatted}
                </span>
              </div>

              {/* Reported Target Content Preview */}
              <TargetPreviewCard preview={activeDetail.target_preview} />

              {/* Participants Strip */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-red-200/70 bg-red-50/30 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider text-red-700 uppercase">
                      Reported Account / Owner
                    </span>
                    {activeDetail.reported_user && (
                      <Link
                        href={`/mu/profile/${activeDetail.reported_user.username || activeDetail.reported_user.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#04A1B7] hover:underline"
                      >
                        Profile <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                  <ParticipantCell person={activeDetail.reported_user} />
                  {activeDetail.reported_user &&
                    !activeDetail.reported_user.is_deleted && (
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-500">
                          {activeDetail.total_reports_against} total report
                          {activeDetail.total_reports_against === 1 ? "" : "s"}
                        </span>
                        <button
                          type="button"
                          disabled={isTogglingSuspend}
                          onClick={() =>
                            void handleToggleAccountSuspension(
                              activeDetail.reported_user!,
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                            activeDetail.reported_user.is_suspended
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-red-300 bg-white text-red-600 hover:bg-red-50"
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {activeDetail.reported_user.is_suspended
                            ? "Unsuspend Account"
                            : "Suspend Account"}
                        </button>
                      </div>
                    )}
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
                      Reported By
                    </span>
                    {activeDetail.reporter && (
                      <Link
                        href={`/mu/profile/${activeDetail.reporter.username || activeDetail.reporter.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#04A1B7] hover:underline"
                      >
                        Profile <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                  <ParticipantCell person={activeDetail.reporter} />
                  <p className="mt-3 text-xs text-gray-500">
                    Block status:{" "}
                    <span className="font-medium text-gray-800">
                      {activeDetail.is_blocked_by_reporter
                        ? "Reporter blocked this user"
                        : "Not blocked"}
                    </span>
                  </p>
                </div>
              </div>

              {/* Reporter Statement */}
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase mb-1.5">
                  Reporter Statement
                </p>
                <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">
                  {activeDetail.details ||
                    "No additional details were submitted by the reporter."}
                </p>
              </div>

              {/* Linked Conversation Evidence */}
              {(activeDetail.conversation_id ||
                activeDetail.industry_conversation_id) && (
                <div className="rounded-xl border border-gray-200 bg-[#F8FAFB] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold tracking-wider text-gray-600 uppercase flex items-center gap-1.5">
                      <MessageSquareText className="h-3.5 w-3.5 text-[#04A1B7]" />
                      Recent Conversation Evidence
                    </p>
                    <span className="text-[11px] text-gray-500">
                      {activeDetail.industry_conversation_id
                        ? "Company Inbox Thread"
                        : "Direct Chat Thread"}
                    </span>
                  </div>

                  {isLoadingDetail && !activeDetail.recent_messages ? (
                    <p className="py-4 text-center text-xs text-gray-400">
                      Loading recent messages…
                    </p>
                  ) : activeDetail.recent_messages &&
                    activeDetail.recent_messages.length > 0 ? (
                    <div className="max-h-40 space-y-2 overflow-y-auto custom-scrollbar pr-1">
                      {activeDetail.recent_messages.map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-lg border px-3 py-2 text-xs ${
                            m.is_reported_message
                              ? "border-rose-400 bg-rose-50 ring-1 ring-rose-300"
                              : m.is_reported_user
                                ? "border-red-200/80 bg-red-50/60"
                                : "border-gray-200/80 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`font-semibold ${
                                  m.is_reported_message || m.is_reported_user
                                    ? "text-red-700"
                                    : "text-gray-800"
                                }`}
                              >
                                {m.sender_name}
                                {m.is_reported_user ? " (Reported)" : ""}
                              </span>
                              {m.is_reported_message && (
                                <span className="rounded bg-rose-600 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wide text-white">
                                  Flagged Message
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-gray-400">
                              {m.created_at_formatted}
                            </span>
                          </div>
                          <p className="text-gray-700 whitespace-pre-wrap break-words">
                            {m.message ||
                              (m.file_name
                                ? `[${m.type}] ${m.file_name}`
                                : `[${m.type}]`)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-3 text-center text-xs text-gray-400">
                      No messages found in the linked conversation.
                    </p>
                  )}
                </div>
              )}

              {/* Internal Moderator Note */}
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-report-note"
                    className="text-xs font-semibold tracking-wider text-gray-500 uppercase"
                  >
                    Internal Moderation Note / Takedown Reason
                  </label>
                  {activeDetail.reviewer &&
                    activeDetail.reviewed_at_formatted && (
                      <span className="text-[11px] text-gray-500">
                        Last reviewed by {activeDetail.reviewer.name} on{" "}
                        {activeDetail.reviewed_at_formatted}
                      </span>
                    )}
                </div>
                <textarea
                  id="admin-report-note"
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal review notes, policy references, or takedown reason sent to owner..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50/70 p-2.5 text-sm text-gray-800 outline-none focus:border-[#04A1B7] focus:bg-white focus:ring-2 focus:ring-[#04A1B7]/15"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={isSavingNote}
                    onClick={() => void handleSaveNote()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#04A1B7] hover:text-[#04A1B7] cursor-pointer disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSavingNote ? "Saving…" : "Save Note"}
                  </button>
                </div>
              </div>
            </div>

            {/* Pinned Footer Moderation Actions */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-white pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() =>
                    void handleModerationUpdate(activeDetail.id, "reviewed", {
                      includeNote: true,
                    })
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer disabled:opacity-50"
                >
                  Mark Reviewed
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() =>
                    void handleModerationUpdate(activeDetail.id, "dismissed", {
                      includeNote: true,
                    })
                  }
                  className="rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 cursor-pointer disabled:opacity-50"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() =>
                    void handleModerationUpdate(activeDetail.id, "resolved", {
                      includeNote: true,
                    })
                  }
                  className="rounded-lg border border-[#04A1B7] bg-[#04A1B7]/10 px-3 py-2 text-xs font-semibold text-[#038A9D] hover:bg-[#04A1B7]/20 cursor-pointer disabled:opacity-50"
                >
                  Mark Resolved
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canRemoveTarget && (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() =>
                      void handleModerationUpdate(activeDetail.id, "resolved", {
                        includeNote: true,
                        moderationAction: "remove_content",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Content
                  </button>
                )}

                {canSuspendOwner && canRemoveTarget ? (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() =>
                      void handleModerationUpdate(activeDetail.id, "resolved", {
                        includeNote: true,
                        moderationAction: "remove_content_and_suspend_owner",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Remove & Suspend Owner
                  </button>
                ) : (
                  canSuspendOwner && (
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        void handleModerationUpdate(
                          activeDetail.id,
                          "resolved",
                          {
                            includeNote: true,
                            moderationAction: "suspend_owner",
                          },
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Resolve & Suspend User
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </CustomModal>

      {/* Delete Report Confirmation Modal */}
      <CustomModal
        open={Boolean(confirmDeleteReport)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteReport(null);
        }}
        title="Delete Safety Report?"
        size="xsm"
      >
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            Are you sure you want to permanently delete report{" "}
            <span className="font-semibold text-gray-900">
              #{confirmDeleteReport?.id}
            </span>
            ? This action cannot be undone.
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
              {isDeleting ? "Deleting…" : "Delete Report"}
            </button>
          </div>
        </div>
      </CustomModal>
    </div>
  );
}

"use client";

import {
  REPORT_TARGET_KIND,
  useAdminInspector,
} from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import type {
  ReportParticipantSummary,
  ReportTargetPreview,
  UserReportStatus,
} from "@/feature/slice/admin/reports/adminReportApi";
import emptyImage from "@/public/empty_user.jpg";
import {
  AlertTriangle,
  BookOpen,
  MessageSquare,
  Briefcase,
  Building2,
  ChevronRight,
  FileText,
  MessageSquareWarning,
  Package,
  UserRound,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import { SafeImage } from "../userDetails/UserDetailsUi";

/** One icon per reportable type; colour is reserved for meaning (priority, status). */
const ENTITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  user: UserRound,
  post: FileText,
  job: Briefcase,
  product: Package,
  publication: BookOpen,
  industry: Building2,
  message: MessageSquareWarning,
  industry_message: MessageSquareWarning,
  comment: MessageSquare,
  reply: MessageSquare,
  group: UsersRound,
};

export function EntityIcon({ type, className = "h-4 w-4" }: { type: string; className?: string }) {
  const Icon = ENTITY_ICONS[type] ?? UserRound;
  return <Icon className={className} />;
}

/** Marks reports whose reason can cause real-world harm (reviewed first). */
export function PriorityBadge() {
  return (
    <span
      title="Harassment, hate speech and scams are reviewed first"
      className="inline-flex items-center gap-1 rounded-md border border-red-100 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700"
    >
      <AlertTriangle className="h-3 w-3" />
      High priority
    </span>
  );
}

export const MODERATION_ACTION_LABELS: Record<string, string> = {
  remove_content: "Content Removed",
  suspend_owner: "Owner Suspended",
  remove_content_and_suspend_owner: "Content Removed & Owner Suspended",
};

/** Status wording used everywhere: "Needs decision" = New + In review. */
export const REPORT_STATUS_LABELS: Record<UserReportStatus, string> = {
  pending: "New",
  reviewed: "In review",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

const STATUS_DOT: Record<UserReportStatus, string> = {
  pending: "bg-amber-500",
  reviewed: "bg-blue-500",
  resolved: "bg-emerald-500",
  dismissed: "bg-gray-400",
};

export function ReportStatusBadge({ status }: { status: UserReportStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-gray-700">
      <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[status] ?? "bg-gray-400"}`} aria-hidden />
      {REPORT_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function ReasonBadge({ reason, label }: { reason: string; label: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-gray-700">
      {label || reason}
    </span>
  );
}

export function EntityTypeBadge({ type, label }: { type: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] font-medium text-gray-600">
      <EntityIcon type={type} className="h-3 w-3 shrink-0" />
      <span>{label || type}</span>
    </span>
  );
}

/** A report participant; the name opens their admin quick view (member profile pages are off-limits to admins). */
export function ParticipantCell({
  person,
  extra,
}: {
  person: ReportParticipantSummary | null;
  extra?: React.ReactNode;
}) {
  const { openUser } = useAdminInspector();

  if (!person) {
    return <span className="text-xs italic text-gray-400">Unavailable / No Owner</span>;
  }

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
        <SafeImage
          src={person.profile_image_url}
          alt={person.name || "User"}
          className="object-cover"
          fallback={<Image src={emptyImage} alt="" fill sizes="36px" className="object-cover" />}
        />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title="View user details"
            onClick={(e) => {
              e.stopPropagation();
              openUser(person.id);
            }}
            className="max-w-[160px] truncate text-left text-sm font-semibold text-gray-900 transition-colors hover:text-[#04A1B7] hover:underline cursor-pointer"
          >
            {person.name || "Unnamed User"}
          </button>
          {person.is_suspended && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
              Suspended
            </span>
          )}
          {person.is_deleted && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-gray-200 bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
              Deleted
            </span>
          )}
        </div>
        <p className="max-w-[185px] truncate text-xs text-gray-500">{person.email || `@${person.username || person.id}`}</p>
        {extra}
      </div>
    </div>
  );
}

/**
 * The reported item. Posts, jobs, products, publications, companies and
 * profiles open in the admin inspector (member-facing /mu pages are not
 * reachable from the admin session). Messages are shown as evidence instead.
 */
export function TargetPreviewCard({
  preview,
  compact = false,
}: {
  preview?: ReportTargetPreview | null;
  compact?: boolean;
}) {
  const inspector = useAdminInspector();
  if (!preview) return null;

  // Comments and replies are reviewed in the context of their post.
  const isCommentLike = preview.type === "comment" || preview.type === "reply";
  const kind = isCommentLike ? (preview.post_id ? "post" : undefined) : REPORT_TARGET_KIND[preview.type];
  const openTarget = () => {
    if (isCommentLike) {
      if (preview.post_id) inspector.openPost(preview.post_id);
      return;
    }
    if (!kind || !preview.id) return;
    const open = {
      user: inspector.openUser,
      post: inspector.openPost,
      report: inspector.openReport,
      job: inspector.openJob,
      product: inspector.openProduct,
      publication: inspector.openPublication,
      company: inspector.openCompany,
      group: inspector.openGroup,
    }[kind];
    open(preview.id);
  };
  // Hidden posts stay viewable to admins; a deleted post no longer has a record to open.
  const canOpen = Boolean(kind && preview.id && preview.exists);

  return (
    <div className={`rounded-xl border border-slate-200/90 bg-slate-50/70 ${compact ? "p-2.5" : "p-3.5"}`}>
      <div className="flex items-start gap-3">
        {preview.image_url && (
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-300">
            <SafeImage
              src={preview.image_url}
              alt={preview.title}
              className="object-cover"
              fallback={<FileText className="h-5 w-5" />}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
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
          <p className="line-clamp-1 text-sm font-semibold text-slate-900">{preview.title}</p>
          {preview.subtitle && <p className="line-clamp-1 text-xs text-slate-500">{preview.subtitle}</p>}
          {preview.excerpt && (
            <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{preview.excerpt}</p>
          )}
        </div>
        {canOpen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openTarget();
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#04A1B7] transition-colors hover:border-[#04A1B7] cursor-pointer"
          >
            {isCommentLike ? "View on post" : `View ${kind === "company" ? "company" : kind === "user" ? "profile" : kind}`}
            <ChevronRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  Tag,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import CustomButton from "@/components/reusable/dashboard/CustomButton";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import { getEffectiveJobStatus } from "@/lib/jobStatusHelper";
import {
  getEmptySalaryFallbackLabel,
  isNonMonetarySalaryType,
} from "@/public/demoData/RealData";
import CommonStatusDropdown, {
  type StatusOption,
} from "@/components/reusable/CommonStatusDropdown";
import type { AdminJobItem } from "@/feature/slice/admin/jobs";
import { useGetAdminJobByIdQuery } from "@/feature/slice/admin/jobs";
import { getSafeExternalUrl, sanitizeJobHtml } from "./jobHelpers";

interface AdminJobViewModalProps {
  job: AdminJobItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReject: (job: AdminJobItem) => void;
  onToggleStatus: (job: AdminJobItem, newStatus: string) => void;
  onEdit?: (job: AdminJobItem) => void;
  isUpdatingStatus?: boolean;
}

interface AdminJobDetailViewProps {
  jobId: number;
  /** Row data shown while the full record loads. */
  initialJob?: AdminJobItem | null;
  /** Omit to show the listing read-only (no reject / restore controls). */
  onReject?: (job: AdminJobItem) => void;
  onToggleStatus?: (job: AdminJobItem, newStatus: string) => void;
  onEdit?: (job: AdminJobItem) => void;
  isUpdatingStatus?: boolean;
  /** Called before leaving the view (e.g. to edit); also shows a Close button. */
  onClose?: () => void;
}

/** Job posting details in a modal — used by the Job Management page. */
export default function AdminJobViewModal({ job, open, onOpenChange, ...actions }: AdminJobViewModalProps) {
  return (
    <CustomModal open={open && Boolean(job)} onOpenChange={onOpenChange} title="Job Posting Details" size="lg">
      {job && open && (
        <AdminJobDetailView jobId={job.id} initialJob={job} onClose={() => onOpenChange(false)} {...actions} />
      )}
    </CustomModal>
  );
}

const BASE_JOB_STATUS_OPTIONS: StatusOption[] = [
  { value: "published", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "closed", label: "Closed" },
  { value: "archive", label: "Archived" },
  { value: "expired", label: "Expired" },
];

/**
 * Full job posting record without a modal wrapper, so it can be shown inside
 * the admin inspector (e.g. when reviewing a report against the job).
 */
export function AdminJobDetailView({
  jobId,
  initialJob = null,
  onReject,
  onToggleStatus,
  onEdit,
  isUpdatingStatus = false,
  onClose,
}: AdminJobDetailViewProps) {
  const { data: detailData, isLoading, isError } = useGetAdminJobByIdQuery(jobId, { skip: !jobId });

  const activeJob = detailData?.data ?? initialJob;
  const appStats = detailData?.application_stats;
  const leaveTo = (action?: (job: AdminJobItem) => void) => {
    if (!activeJob || !action) return;
    onClose?.();
    action(activeJob);
  };

  if (!activeJob) {
    if (isLoading) {
      return (
        <div className="space-y-4 py-2" aria-busy="true">
          <div className="h-16 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-32 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      );
    }
    return (
      <p role="alert" className="py-10 text-center text-sm text-red-600">
        {isError ? "This job posting could not be loaded — it may have been deleted." : "Job posting not found."}
      </p>
    );
  }

  const effectiveStatus = getEffectiveJobStatus(
    activeJob.status,
    activeJob.announcement_start_date,
    activeJob.announcement_end_date
  );

  const safeWebsite = getSafeExternalUrl(activeJob.website);
  const safeLocationUrl = getSafeExternalUrl(activeJob.location_url);

  const modalStatusOptions: StatusOption[] = [
    ...BASE_JOB_STATUS_OPTIONS,
  ];
  if (effectiveStatus === "scheduled") {
    modalStatusOptions.unshift({ value: "scheduled", label: "Scheduled" });
  } else if (effectiveStatus === "draft") {
    modalStatusOptions.unshift({ value: "draft", label: "Draft" });
  } else if (effectiveStatus === "rejected") {
    modalStatusOptions.unshift({ value: "rejected", label: "Rejected" });
  }

  const isRejected = activeJob.status === "rejected";
  const isPublished = activeJob.status === "published";

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return String(dateStr);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "scheduled":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
            <Clock className="h-3.5 w-3.5" /> Scheduled
          </span>
        );
      case "published":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> Active
          </span>
        );
      case "paused":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <Clock className="h-3.5 w-3.5" /> Paused
          </span>
        );
      case "closed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
            <XCircle className="h-3.5 w-3.5" /> Closed
          </span>
        );
      case "expired":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <Clock className="h-3.5 w-3.5" /> Expired
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
            <XCircle className="h-3.5 w-3.5" /> Rejected
          </span>
        );
      case "draft":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 capitalize">
            {status}
          </span>
        );
    }
  };

  const parsedTags: string[] = (() => {
    if (!activeJob.tags) return [];
    if (Array.isArray(activeJob.tags)) return activeJob.tags;
    try {
      const parsed = JSON.parse(activeJob.tags);
      return Array.isArray(parsed) ? parsed : [String(activeJob.tags)];
    } catch {
      return String(activeJob.tags).split(",").map((t) => t.trim()).filter(Boolean);
    }
  })();

  return (
      <div className="space-y-6 px-1 py-2">
        {/* Rejection Banner */}
        {isRejected && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/90 p-4 text-red-900 shadow-sm">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
            <div className="space-y-1 text-xs">
              <p className="text-sm font-bold text-red-800">
                This job posting is currently REJECTED
              </p>
              <p className="font-medium text-red-700">
                Reason: &ldquo;{activeJob.rejection_reason || "Violation of community rules or listing guidelines"}&rdquo;
              </p>
              {activeJob.reviewed_at && (
                <p className="text-[11px] text-red-600">
                  Reviewed at: {new Date(activeJob.reviewed_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Draft Notice Banner */}
        {effectiveStatus === "draft" && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-900 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="space-y-0.5 text-xs">
                <p className="text-sm font-bold text-amber-800">
                  This job post is currently a Draft
                </p>
                <p className="text-amber-700">
                  It is not visible to candidates. Complete all required steps to publish.
                </p>
              </div>
            </div>
            {onEdit && (
              <button
                type="button"
                onClick={() => leaveTo(onEdit)}
                className="shrink-0 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 transition-colors cursor-pointer"
              >
                Complete & Publish
              </button>
            )}
          </div>
        )}

        {/* Header Profile / Basic Info */}
        <div className="flex flex-col gap-4 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {activeJob.industry?.logo ? (
              <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-sm">
                <Image
                  src={activeJob.industry.logo}
                  alt={activeJob.industry.name || "Industry Logo"}
                  fill
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 text-gray-500 shadow-sm">
                <Building2 className="h-8 w-8" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-gray-900">
                  {activeJob.job_title}
                </h3>
                {effectiveStatus === "draft" ? (
                  <button
                    type="button"
                    onClick={() => leaveTo(onEdit)}
                    title="Draft job - Click to complete and publish"
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-[#FEF6E6] px-3 py-1 text-xs font-semibold text-[#d97706] hover:bg-amber-100/90 transition-colors cursor-pointer shadow-2xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d97706] shrink-0" />
                    Draft
                  </button>
                ) : !onToggleStatus ? (
                  getStatusBadge(effectiveStatus)
                ) : (
                  <CommonStatusDropdown
                    value={effectiveStatus}
                    options={modalStatusOptions}
                    onChange={(newStatus) => {
                      if (newStatus === "scheduled") return;
                      onToggleStatus(activeJob, newStatus);
                    }}
                    isLoading={isUpdatingStatus}
                  />
                )}
              </div>
              <p className="text-sm font-medium text-gray-600">
                {activeJob.industry?.name || "Verified Partner"}
              </p>
              <p className="text-xs text-gray-400">
                Job ID: <span className="font-mono font-medium text-gray-600">{activeJob.job_id}</span>
                {activeJob.network_type && (
                  <span className="ml-2 inline-block rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-800 uppercase">
                    {activeJob.network_type}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => leaveTo(onEdit)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#04A1B7] bg-white px-3 py-2 text-xs font-semibold text-[#04A1B7] shadow-2xs transition hover:bg-cyan-50 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Job</span>
              </button>
            )}
            <Link
              href={`/dashboard/jobs/${activeJob.id}/applicants`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#04A1B7] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#038A9D]"
            >
              <Users className="h-4 w-4" />
              View Applicants ({activeJob.applications_count ?? 0})
            </Link>
          </div>
        </div>

        {/* Applicant Stage Stats Bar */}
        {appStats && (
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Applications Overview ({appStats.total} total)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7 text-center">
              <div className="rounded-xl border border-amber-200 bg-white p-2">
                <span className="block text-xs font-medium text-amber-700">Pending</span>
                <span className="text-base font-bold text-amber-900">{appStats.pending}</span>
              </div>
              <div className="rounded-xl border border-blue-200 bg-white p-2">
                <span className="block text-xs font-medium text-blue-700">Reviewing</span>
                <span className="text-base font-bold text-blue-900">{appStats.reviewing}</span>
              </div>
              <div className="rounded-xl border border-purple-200 bg-white p-2">
                <span className="block text-xs font-medium text-purple-700">Shortlisted</span>
                <span className="text-base font-bold text-purple-900">{appStats.shortlisted}</span>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-white p-2">
                <span className="block text-xs font-medium text-indigo-700">Interview</span>
                <span className="text-base font-bold text-indigo-900">{appStats.interviewed}</span>
              </div>
              <div className="rounded-xl border border-teal-200 bg-white p-2">
                <span className="block text-xs font-medium text-teal-700">Offered</span>
                <span className="text-base font-bold text-teal-900">{appStats.offered}</span>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white p-2">
                <span className="block text-xs font-medium text-emerald-700">Hired</span>
                <span className="text-base font-bold text-emerald-900">{appStats.hired}</span>
              </div>
              <div className="rounded-xl border border-red-200 bg-white p-2">
                <span className="block text-xs font-medium text-red-700">Rejected</span>
                <span className="text-base font-bold text-red-900">{appStats.rejected}</span>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Metadata Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <Building2 className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-gray-400 uppercase">Position & Category</p>
              <p className="text-xs font-semibold text-gray-800">
                {activeJob.position || "General"} {activeJob.category ? `• ${activeJob.category}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <MapPin className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-gray-400 uppercase">Work Mode & Location</p>
              <p className="text-xs font-semibold text-gray-800 capitalize">
                {activeJob.work_mode ? activeJob.work_mode.replace(/_/g, " ") : "Not specified"} {activeJob.state?.name ? `• ${activeJob.state.name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <DollarSign className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-gray-400 uppercase">Salary Range</p>
              <p className="text-xs font-semibold text-gray-800">
                {isNonMonetarySalaryType(activeJob.salary_type) || (!activeJob.salary_min && !activeJob.salary_max) ? (
                  getEmptySalaryFallbackLabel(activeJob.salary_type)
                ) : (
                  <>
                    ${Number(activeJob.salary_min || 0).toLocaleString()} - ${Number(activeJob.salary_max || 0).toLocaleString()}
                    {activeJob.salary_type ? ` / ${activeJob.salary_type}` : ""}
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <UserCheck className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-gray-400 uppercase">Employment & Experience</p>
              <p className="text-xs font-semibold text-gray-800 capitalize">
                {activeJob.employment_type ? activeJob.employment_type.replace(/_/g, " ") : "Not specified"} {activeJob.experience ? `• ${activeJob.experience}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <Mail className="h-5 w-5 text-gray-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-gray-400 uppercase">Contact Email</p>
              <p className="text-xs font-semibold text-gray-800 truncate">{activeJob.email || "Not specified"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <Calendar className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-gray-400 uppercase">Created Date</p>
              <p className="text-xs font-semibold text-gray-800">
                {formatDate(activeJob.created_at) || "N/A"}
              </p>
            </div>
          </div>

          {/* Contact Phone if available */}
          {activeJob.phone_number && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
              <Phone className="h-5 w-5 text-gray-400 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-gray-400 uppercase">Contact Phone</p>
                <p className="text-xs font-semibold text-gray-800">{activeJob.phone_number}</p>
              </div>
            </div>
          )}

          {/* Safe Website link if available */}
          {safeWebsite && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
              <Globe className="h-5 w-5 text-gray-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-400 uppercase">Company Website</p>
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs font-semibold text-[#04A1B7] hover:underline truncate"
                >
                  {activeJob.website}
                </a>
              </div>
            </div>
          )}

          {/* Safe Location URL link if available */}
          {safeLocationUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
              <MapPin className="h-5 w-5 text-gray-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-400 uppercase">Map / Portal URL</p>
                <a
                  href={safeLocationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs font-semibold text-[#04A1B7] hover:underline truncate"
                >
                  View on Map / Portal
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Posting Schedule */}
        <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
            Schedule &amp; Application Deadline
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-2xs">
              <Calendar className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-gray-400 uppercase">Start Date</p>
                <p className="text-xs font-bold text-gray-800">
                  {formatDate(activeJob.announcement_start_date) || "Immediate / Not Specified"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-2xs">
              <Clock className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-gray-400 uppercase">Application Deadline</p>
                <p className="text-xs font-bold text-gray-800">
                  {formatDate(activeJob.announcement_end_date) || "Open Until Filled"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-2xs">
              <Calendar className="h-5 w-5 text-gray-500 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-gray-400 uppercase">Posted Date</p>
                <p className="text-xs font-bold text-gray-800">
                  {formatDate(activeJob.created_at) || "N/A"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Job Description (Sanitized against Stored XSS) */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Job Description & Responsibilities
          </h4>
          {activeJob.job_description && activeJob.job_description.trim() ? (
            <div
              className="prose prose-sm max-w-none rounded-2xl border border-gray-100 bg-gray-50/50 p-4 text-xs leading-relaxed text-gray-700"
              dangerouslySetInnerHTML={{ __html: sanitizeJobHtml(activeJob.job_description) }}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-4 text-xs text-gray-500 italic">
              No job description provided yet ({effectiveStatus === "draft" ? "Draft" : "Empty"}).
            </div>
          )}
        </div>

        {/* Tags */}
        {parsedTags.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Tags & Skills
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {parsedTags.map((t, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 shadow-2xs"
                >
                  <Tag className="h-3 w-3 text-gray-400" />
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <div className="flex items-center gap-2">
            {isRejected && onToggleStatus && (
              <CustomButton
                type="button"
                variant="primary"
                loading={isUpdatingStatus}
                loadingText="Restoring..."
                onClick={() => onToggleStatus(activeJob, "published")}
              >
                Restore & Publish
              </CustomButton>
            )}
            {!isRejected && onReject && (
              <CustomButton
                type="button"
                variant="destructive"
                onClick={() => onReject(activeJob)}
              >
                Reject Listing
              </CustomButton>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <CustomButton
                type="button"
                variant="outline"
                onClick={() => leaveTo(onEdit)}
              >
                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                Edit Job
              </CustomButton>
            )}
            {onClose && (
              <CustomButton type="button" variant="ghost" onClick={onClose}>
                Close
              </CustomButton>
            )}
          </div>
        </div>
      </div>
  );
}


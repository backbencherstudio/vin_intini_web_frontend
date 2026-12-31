"use client";

import { AdminJobDetailView } from "@/app/(Front-End)/_components/adminDashboard/jobs/AdminJobViewModal";
import { ProductDetailView } from "@/app/(Front-End)/_components/adminDashboard/psychology/ProductViewModal";
import PublicationDetailView from "@/app/(Front-End)/_components/adminDashboard/publications/PublicationDetailView";
import {
  type AdminJobStatus,
  useRejectAdminJobMutation,
  useUpdateAdminJobStatusMutation,
} from "@/feature/slice/admin/jobs";
import { useGetAdminPartnerByIdQuery, useToggleAdminPartnerPauseMutation } from "@/feature/slice/admin/partner";
import {
  type AdminProductStatus,
  useRejectAdminProductMutation,
  useUpdateAdminProductStatusMutation,
} from "@/feature/slice/admin/products";
import { useTogglePublicationStatusMutation } from "@/feature/slice/admin/publication";
import { isPublicationLiveStatus } from "@/lib/publicationStatus";
import { Briefcase, Building2, Globe, MapPin, Package, Pause, Play, Power, PowerOff, Users } from "lucide-react";
import { SafeImage } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserDetailsUi";
import { useState } from "react";
import toast from "react-hot-toast";
import { useAdminInspector } from "./AdminInspectorContext";
import Image from "next/image";
import emptyImage from "@/public/empty_user.jpg";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { data?: { message?: string } })?.data?.message || fallback;

/**
 * Reason form shown inline above a listing (never as a second modal). The
 * backend requires 5–1000 characters and shows the reason to the owner.
 */
function InlineRejectForm({
  subject,
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  subject: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const tooShort = reason.trim().length < 5;

  return (
    <section className="rounded-xl border border-red-200 bg-red-50/40 p-4 text-sm">
      <h3 className="font-semibold text-gray-900">Reject this {subject}?</h3>
      <p className="mt-0.5 text-xs text-gray-600">It is hidden from members. The owner sees the reason below.</p>
      <textarea
        autoFocus
        rows={3}
        maxLength={1000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. Misleading claims — violates the listing guidelines."
        aria-label="Rejection reason"
        className="mt-2.5 w-full rounded-lg border border-gray-200 bg-white p-2.5 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-gray-500">{tooShort ? "At least 5 characters." : `${reason.trim().length}/1000`}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || tooShort}
            onClick={() => onConfirm(reason.trim())}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? "Rejecting…" : `Reject ${subject}`}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Job                                                                */
/* ------------------------------------------------------------------ */

export function JobInspectorView({ jobId }: { jobId: number }) {
  const [rejecting, setRejecting] = useState(false);
  const [updateStatus, { isLoading: isUpdating }] = useUpdateAdminJobStatusMutation();
  const [rejectJob, { isLoading: isRejecting }] = useRejectAdminJobMutation();

  const changeStatus = async (status: string) => {
    try {
      const res = await updateStatus({ id: jobId, status: status as AdminJobStatus }).unwrap();
      toast.success(res?.message || "Job status updated.");
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update the job status."));
    }
  };

  const reject = async (reason: string) => {
    try {
      const res = await rejectJob({ id: jobId, reason }).unwrap();
      toast.success(res?.message || "Job posting rejected.");
      setRejecting(false);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to reject the job posting."));
    }
  };

  return (
    <div className="space-y-4">
      {rejecting && (
        <InlineRejectForm
          subject="job posting"
          isSubmitting={isRejecting}
          onCancel={() => setRejecting(false)}
          onConfirm={(reason) => void reject(reason)}
        />
      )}
      <AdminJobDetailView
        jobId={jobId}
        isUpdatingStatus={isUpdating}
        onToggleStatus={(_job, status) => void changeStatus(status)}
        onReject={() => setRejecting(true)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Product                                                            */
/* ------------------------------------------------------------------ */

export function ProductInspectorView({ productId }: { productId: number }) {
  const [rejecting, setRejecting] = useState(false);
  const [updateStatus, { isLoading: isUpdating }] = useUpdateAdminProductStatusMutation();
  const [rejectProduct, { isLoading: isRejecting }] = useRejectAdminProductMutation();

  const changeStatus = async (status: AdminProductStatus) => {
    try {
      const res = await updateStatus({ id: productId, status }).unwrap();
      toast.success(res?.message || "Product status updated.");
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update the product status."));
    }
  };

  const reject = async (reason: string) => {
    try {
      const res = await rejectProduct({ id: productId, reason }).unwrap();
      toast.success(res?.message || "Product rejected.");
      setRejecting(false);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to reject the product."));
    }
  };

  return (
    <div className="space-y-4">
      {rejecting && (
        <InlineRejectForm
          subject="product"
          isSubmitting={isRejecting}
          onCancel={() => setRejecting(false)}
          onConfirm={(reason) => void reject(reason)}
        />
      )}
      <ProductDetailView
        productId={productId}
        isUpdatingStatus={isUpdating}
        onToggleStatus={(_product, next) => void changeStatus(next)}
        onReject={() => setRejecting(true)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Publication                                                        */
/* ------------------------------------------------------------------ */

export function PublicationInspectorView({ publicationId }: { publicationId: number }) {
  const [toggleStatus, { isLoading }] = useTogglePublicationStatusMutation();

  const toggle = async () => {
    try {
      const res = await toggleStatus(publicationId).unwrap();
      toast.success(res?.message || "Publication status updated.");
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update the publication."));
    }
  };

  return (
    <PublicationDetailView
      publicationId={publicationId}
      actions={(publication) =>
        publication.is_deleted ? null : (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void toggle()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 cursor-pointer ${
              isPublicationLiveStatus(publication.status)
                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            {isPublicationLiveStatus(publication.status) ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
            {isLoading ? "Saving…" : isPublicationLiveStatus(publication.status) ? "Deactivate" : "Publish"}
          </button>
        )
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Company                                                            */
/* ------------------------------------------------------------------ */

export function CompanyInspectorView({ companyId }: { companyId: number }) {
  const { openUser } = useAdminInspector();
  const { data, isLoading, isError, refetch } = useGetAdminPartnerByIdQuery(companyId);
  const [togglePause, { isLoading: isToggling }] = useToggleAdminPartnerPauseMutation();
  const [confirmingPause, setConfirmingPause] = useState(false);
  const company = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-4 py-1" aria-busy="true">
        <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (isError || !company) {
    return (
      <div role="alert" className="py-10 text-center text-sm">
        <p className="text-red-600">This company could not be loaded.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 rounded-lg bg-[#04A1B7] px-4 py-2 font-medium text-white hover:bg-[#038A9D] cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  const setPaused = async (isPaused: boolean) => {
    try {
      const res = await togglePause({ id: company.id, is_paused: isPaused }).unwrap();
      toast.success(res?.message || (isPaused ? "Company paused." : "Company resumed."));
      setConfirmingPause(false);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update the company."));
    }
  };

  const stats = [
    { label: "Jobs", value: company.counts.jobs, icon: Briefcase },
    { label: "Products", value: company.counts.products, icon: Package },
    { label: "Publications", value: company.counts.publications, icon: Building2 },
    { label: "Followers", value: company.counts.followers, icon: Users },
  ];

  return (
    <div className="space-y-5 text-sm">
      {company.is_deleted && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          This company page was deleted and is no longer visible to members.
        </p>
      )}
      {company.is_paused && !company.is_deleted && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          This company page is paused — its jobs, products and profile are hidden from members.
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 text-gray-400">
            <SafeImage
              src={company.logo_url}
              alt={company.name}
              className="object-contain p-1"
              fallback={<Building2 className="h-7 w-7" />}
            />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-gray-900">{company.name}</h2>
            <p className="text-gray-600">{company.industry || "Organization"}</p>
            {company.tagline && <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">{company.tagline}</p>}
          </div>
        </div>

        {!company.is_deleted &&
          (confirmingPause ? (
            <div role="alertdialog" className="w-full rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs sm:w-72">
              <p className="text-amber-900">Pause this company? Its page, jobs and products are hidden until resumed.</p>
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  type="button"
                  disabled={isToggling}
                  onClick={() => setConfirmingPause(false)}
                  className="rounded-md border border-gray-200 bg-white px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isToggling}
                  onClick={() => void setPaused(true)}
                  className="rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                >
                  {isToggling ? "Pausing…" : "Pause company"}
                </button>
              </div>
            </div>
          ) : company.is_paused ? (
            <button
              type="button"
              disabled={isToggling}
              onClick={() => void setPaused(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" /> {isToggling ? "Resuming…" : "Resume company"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingPause(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" /> Pause company
            </button>
          ))}
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-xs text-gray-500">
              <stat.icon className="h-3.5 w-3.5" /> {stat.label}
            </dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-gray-900">{stat.value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>

      {company.description && (
        <section>
          <h3 className="mb-1.5 text-xs font-semibold text-gray-900">About</h3>
          <p className="line-clamp-6 whitespace-pre-line leading-relaxed text-gray-700">{company.description}</p>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs font-semibold text-gray-900">Owner</h3>
          {company.owner ? (
            <button
              type="button"
              onClick={() => company.owner && openUser(company.owner.id)}
              className="group flex items-center gap-2.5 text-left cursor-pointer"
              title="View user details"
            >
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-400">
                <SafeImage
                  src={company.owner.profile_image_url}
                  alt=""
                  className="object-cover"
                  fallback={<Image src={emptyImage} alt="" fill sizes="36px" className="object-cover" />}
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-gray-900 group-hover:text-[#04A1B7] group-hover:underline">
                  {company.owner.full_name}
                </span>
                <span className="block truncate text-xs text-gray-500">{company.owner.email}</span>
              </span>
            </button>
          ) : (
            <p className="text-gray-400">No owner on record.</p>
          )}
        </div>
        <dl className="space-y-1.5 text-xs">
          <h3 className="mb-2 text-xs font-semibold text-gray-900">Details</h3>
          {company.website && (
            <div className="flex items-center gap-1.5 text-gray-700">
              <Globe className="h-3.5 w-3.5 text-gray-400" />
              <a href={company.website} target="_blank" rel="noopener noreferrer" className="truncate text-[#04A1B7] hover:underline">
                {company.website}
              </a>
            </div>
          )}
          {company.address && (
            <div className="flex items-center gap-1.5 text-gray-700">
              <MapPin className="h-3.5 w-3.5 text-gray-400" /> {company.address}
            </div>
          )}
          <div className="text-gray-500">
            {company.company_size ? `${company.company_size} employees · ` : ""}Created {company.created_at_formatted ?? "—"} ·{" "}
            {company.counts.reports} report{company.counts.reports === 1 ? "" : "s"}
          </div>
        </dl>
      </section>
    </div>
  );
}

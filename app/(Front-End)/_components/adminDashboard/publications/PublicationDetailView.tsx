"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { useGetPublicationByIdQuery } from "@/feature/slice/admin/publication";
import type { PublicationItem } from "@/feature/slice/admin/publication/publicationType";
import {
  getPublicationCategoryLabel,
  getPublicationStatusBadgeClasses,
  getPublicationStatusLabel,
  parsePublicationFocusList,
} from "@/lib/publicationStatus";
import userIcon from "@/public/images/admin/parterner.png";
import { ExternalLink, Eye, FileDown } from "lucide-react";
import Image from "next/image";

/** Plain text from the rich-text abstract (entities decoded, tags stripped). */
export function htmlToText(value?: string | null) {
  if (!value) return "";

  const decoded = value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code: string) => {
    if (code[0] === "#") {
      const point = code[1]?.toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
    }
    const namedEntities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
    return namedEntities[code.toLowerCase()] ?? entity;
  });

  return decoded
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "• ")
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Full publication record without a modal wrapper. Used by the publications
 * page (inside its own modal) and by the admin inspector when a publication
 * is reported. `actions` renders extra controls (e.g. activate / deactivate).
 */
export default function PublicationDetailView({
  publicationId,
  initialPublication = null,
  actions,
}: {
  publicationId: number;
  initialPublication?: PublicationItem | null;
  actions?: (publication: PublicationItem) => React.ReactNode;
}) {
  const { openUser, openCompany } = useAdminInspector();
  const { data, isLoading, isError } = useGetPublicationByIdQuery(publicationId, { skip: !publicationId });
  const publication = data?.data ?? initialPublication;

  if (!publication) {
    if (isLoading) {
      return (
        <div className="space-y-4 p-2" aria-busy="true">
          <div className="h-14 animate-pulse rounded-lg bg-gray-100" />
          <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
          <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
        </div>
      );
    }
    return (
      <p role="alert" className="py-10 text-center text-sm text-red-600">
        {isError ? "This publication could not be loaded — it may have been deleted." : "Publication not found."}
      </p>
    );
  }

  const focusItems = parsePublicationFocusList(publication.publication_focus, publication.publication_focuses);
  const creatorName = publication.creator?.name || publication.creator?.full_name || "Creator";

  return (
    <div className="space-y-6 p-2 text-sm">
      {publication.is_deleted && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          This publication was deleted{publication.deleted_at ? ` on ${publication.deleted_at}` : ""} and is no longer visible to members.
        </p>
      )}

      {/* Header / ID & Status */}
      <div className="flex flex-col gap-2 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="rounded border bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-700">{publication.publication_id}</span>
          <h2 className="mt-1.5 text-lg font-bold text-gray-900">{publication.title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getPublicationStatusBadgeClasses(publication.status)}`}>
            {getPublicationStatusLabel(publication.status)}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-700">{publication.network_type}</span>
          {actions?.(publication)}
        </div>
      </div>

      {/* Abstract */}
      <div>
        <h4 className="mb-1 font-semibold text-gray-900">Short Abstract</h4>
        <p className="whitespace-pre-line rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs leading-relaxed text-gray-600 sm:text-sm">
          {htmlToText(publication.short_abstract || publication.abstract) || "No abstract provided."}
        </p>
      </div>

      {/* Meta Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        <div>
          <span className="text-xs font-medium text-gray-400">Publication Category</span>
          <p className="font-medium text-gray-800">
            {publication.publication_type_label || getPublicationCategoryLabel(publication.publication_type)}
          </p>
        </div>

        {focusItems.length > 0 && (
          <div className="col-span-2">
            <span className="mb-1 block text-xs font-medium text-gray-400">Publication Focus Areas</span>
            <div className="flex flex-wrap gap-1.5">
              {focusItems.map((focus) => (
                <span
                  key={focus}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-gray-800"
                >
                  {focus}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <span className="text-xs font-medium text-gray-400">Authors</span>
          <p className="font-medium text-gray-800">{publication.authors?.join(", ") || "-"}</p>
        </div>
        <div>
          <span className="text-xs font-medium text-gray-400">Published Date</span>
          <p className="font-medium text-gray-800">{publication.created_at || "-"}</p>
        </div>
        <div>
          <span className="text-xs font-medium text-gray-400">Total Views</span>
          <p className="flex items-center gap-1 font-medium tabular-nums text-gray-800">
            <Eye className="h-3.5 w-3.5 text-blue-500" />
            {(publication.views_count ?? 0).toLocaleString()}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium text-gray-400">Unique Views</span>
          <p className="flex items-center gap-1 font-medium tabular-nums text-gray-800">
            <Eye className="h-3.5 w-3.5 text-emerald-600" />
            {(publication.unique_views_count ?? 0).toLocaleString()}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium text-gray-400">Information Confirmed</span>
          <p className="font-medium text-gray-800">{publication.information_confirmed ? "Yes" : "No"}</p>
        </div>
      </div>

      {/* Creator */}
      {publication.creator && (
        <div className="rounded-xl border border-gray-200 bg-slate-50/50 p-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Submitted By (Creator)</h4>
          <div className="flex items-center gap-3">
            <Image
              src={publication.creator.profile_image_url || userIcon}
              alt={creatorName}
              width={40}
              height={40}
              unoptimized={Boolean(publication.creator.profile_image_url)}
              className="h-10 w-10 rounded-full border border-gray-200 object-cover"
            />
            <div>
              <button
                type="button"
                onClick={() => publication.creator && openUser(publication.creator.id)}
                className="font-semibold text-gray-900 hover:text-[#04A1B7] hover:underline cursor-pointer"
                title="View user details"
              >
                {creatorName}
              </button>
              <p className="text-xs text-gray-500">
                {publication.creator.email}
                {publication.creator.tier && (
                  <span className="ml-2 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium capitalize text-purple-700">
                    {publication.creator.tier.replace("_", " ")}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Company */}
      {publication.industry && (
        <div className="rounded-xl border border-gray-200 bg-slate-50/50 p-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Associated Industry / Company</h4>
          <div className="flex items-center gap-3">
            {publication.industry.logo_url && (
              <Image
                src={publication.industry.logo_url}
                alt={publication.industry.name}
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 rounded border border-gray-200 object-cover"
              />
            )}
            <div>
              <button
                type="button"
                onClick={() => publication.industry && openCompany(publication.industry.id)}
                className="font-semibold text-gray-900 hover:text-[#04A1B7] hover:underline cursor-pointer"
                title="View company"
              >
                {publication.industry.name}
              </button>
              {publication.industry.website && (
                <a
                  href={publication.industry.website}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-xs text-primaryColor hover:underline"
                >
                  {publication.industry.website}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Links and Attachments */}
      {(publication.attachment_url || publication.website_url) && (
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {publication.attachment_url && (
            <a
              href={publication.attachment_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-primaryColor px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <FileDown className="h-4 w-4" />
              Download PDF Attachment
            </a>
          )}
          {publication.website_url && (
            <a
              href={publication.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" />
              Visit Publication Website
            </a>
          )}
        </div>
      )}
    </div>
  );
}

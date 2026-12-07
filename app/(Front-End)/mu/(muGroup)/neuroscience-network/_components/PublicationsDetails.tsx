"use client";

import { useLikeSinglePublicationMutation } from "@/feature/slice/jobs/publicationSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import {
  getPublicationCategoryLabel,
  getPublicationPublisherMeta,
  getPublicationStatusBadgeClasses,
  getPublicationStatusLabel,
  parsePublicationFocusList,
} from "@/lib/publicationStatus";
import { cn, sanitizeHtml } from "@/lib/utils";
import { LikeIcon, OpenEyeIcon, PdfIcon } from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Download,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import PublicationActionMenu from "../../psychology-network/industry/publications/_components/PublicationActionMenu";

interface PublicationsDetailsProps {
  publication: any;
}

export default function PublicationsDetails({
  publication,
}: PublicationsDetailsProps) {
  const pathname = usePathname();
  const [likeSinglePublication, { isLoading: isLiking }] =
    useLikeSinglePublicationMutation();
  const { data: myProfile } = useGetUserProfileQuery("profile");
  const currentUserId = myProfile?.user?.id;
  const isOwner = Boolean(
    currentUserId &&
      (publication?.creator_id || publication?.creator?.id) &&
      Number(currentUserId) ===
        Number(publication?.creator_id ?? publication?.creator?.id),
  );

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [publisherImgError, setPublisherImgError] = useState<boolean>(false);

  const isPsychology = pathname.includes("psychology");
  const listHref = isPsychology
    ? "/mu/psychology-network/industry/publications"
    : "/mu/neuroscience-network/industry/publications";

  const handleLike = async () => {
    if (!publication?.id) return;
    try {
      await likeSinglePublication(publication.id).unwrap();
    } catch (error) {
      console.error("Failed to like publication:", error);
    }
  };

  const hasAttachment = Boolean(
    publication?.attachment_url || publication?.attachment,
  );
  const attachmentUrl =
    publication?.attachment_url || publication?.attachment || "#";

  const attachmentFileName = (() => {
    if (publication?.attachment_name) {
      return String(publication.attachment_name);
    }
    if (publication?.title && publication?.file_extension) {
      return `${publication.title}.${publication.file_extension}`;
    }
    if (publication?.attachment) {
      const name = String(publication.attachment).split("/").pop();
      if (name) return name;
    }
    return publication?.title || "Publication Document";
  })();

  const rawWebsite = String(publication?.website_url || "").trim();
  const referenceHref = rawWebsite
    ? /^https?:\/\//i.test(rawWebsite)
      ? rawWebsite
      : `https://${rawWebsite}`
    : "";

  const referenceHost = (() => {
    if (!referenceHref) return "";
    try {
      return new URL(referenceHref).hostname.replace(/^www\./i, "");
    } catch {
      return referenceHref;
    }
  })();

  const rawAbstract =
    publication?.abstract ||
    publication?.short_abstract ||
    "No abstract provided.";

  const isHtml = /<[a-z][\s\S]*>/i.test(rawAbstract);

  const paragraphs = useMemo(() => {
    if (isHtml) return [];
    return rawAbstract
      .split(/\r?\n+/)
      .map((p: string) => p.trim())
      .filter(Boolean);
  }, [rawAbstract, isHtml]);

  const isLongAbstract = isHtml
    ? rawAbstract.length > 650
    : paragraphs.length > 4 || rawAbstract.length > 750;

  if (!publication) return null;

  const {
    name: publisherName,
    image: publisherImage,
    profileHref: publisherProfileHref,
  } = getPublicationPublisherMeta(publication);
  const authors: string[] = Array.isArray(publication?.authors)
    ? publication.authors.filter(Boolean)
    : [];

  const categoryLabel =
    publication.publication_type_label ||
    getPublicationCategoryLabel(publication.publication_type);
  const formattedDate =
    publication.created_at || publication.publication_date
      ? dayjs(publication.created_at || publication.publication_date).format(
          "DD MMM YYYY",
        )
      : "—";

  return (
    <div className="w-full my-3 sm:my-4 space-y-4">
      {/* Top Breadcrumb / Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={listHref}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-descriptionColor hover:text-primaryColor transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            Back to {isPsychology ? "Psychology" : "Neuroscience"} Publications
          </span>
        </Link>
      </div>

      {/* Main Editorial Publication Sheet */}
      <article className="w-full bg-white rounded-xl sm:rounded-2xl border border-borderColor/70 shadow-xs">
        {/* Editorial Header */}
        <header className="px-5 py-5 sm:px-8 sm:py-7 border-b border-borderColor/60 space-y-4">
          {/* Eyebrow Category + Status */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-wider text-primaryColor">
              <span>{categoryLabel}</span>
              {(() => {
                const focusItems = parsePublicationFocusList(
                  publication.publication_focus,
                  publication.publication_focuses,
                );
                if (focusItems.length === 0) return null;
                const preview = focusItems.slice(0, 2).join(", ");
                const remaining = focusItems.length - 2;
                return (
                  <>
                    <span className="text-borderColor hidden sm:inline">•</span>
                    <span
                      title={focusItems.join(", ")}
                      className="text-descriptionColor"
                    >
                      {preview}
                      {remaining > 0 ? ` (+${remaining} more)` : ""}
                    </span>
                  </>
                );
              })()}
              {(publication.is_boosted || publication.is_sponsored) && (
                <>
                  <span className="text-borderColor hidden sm:inline">•</span>
                  <span className="text-amber-600">Featured</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {publication.status && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    getPublicationStatusBadgeClasses(publication.status),
                  )}
                >
                  {publication.status_label ||
                    getPublicationStatusLabel(publication.status)}
                </span>
              )}
              {!isOwner && (publication?.id || publication?.publication_id) && (
                <PublicationActionMenu
                  reportableId={publication.id || publication.publication_id}
                  targetTitle={publication.title}
                  targetSubtitle={
                    authors.length > 0
                      ? authors.join(", ")
                      : publication.industry?.name || undefined
                  }
                />
              )}
            </div>
          </div>

          {/* Paper Title */}
          <h1 className="text-xl sm:text-2xl lg:text-[30px] font-bold text-headerColor leading-[1.28] tracking-[-0.015em] break-words">
            {publication.title}
          </h1>

          {/* Authors Byline (Journal style) */}
          {authors.length > 0 && (
            <p className="text-sm sm:text-[15px] text-headerColor/85 leading-relaxed break-words">
              <span className="text-descriptionColor font-normal mr-1.5">
                By
              </span>
              <span className="font-medium">{authors.join(", ")}</span>
            </p>
          )}

          {/* Publisher & Date Meta Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs sm:text-sm text-descriptionColor">
            {publisherName && (() => {
              const publisherContent = (
                <>
                  {publisherImage && !publisherImgError ? (
                    <img
                      src={publisherImage}
                      alt={publisherName}
                      onError={() => setPublisherImgError(true)}
                      className="w-5 h-5 rounded-full object-cover border border-borderColor/70 shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-slate-100 border border-borderColor/70 text-[10px] font-bold text-headerColor inline-flex items-center justify-center shrink-0">
                      {publisherName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span
                    className={cn(
                      "font-medium text-headerColor",
                      publisherProfileHref &&
                        "group-hover:text-primaryColor group-hover:underline",
                    )}
                  >
                    {publisherName}
                  </span>
                </>
              );

              return publisherProfileHref ? (
                <Link
                  href={publisherProfileHref}
                  className="group inline-flex items-center gap-2 transition-colors"
                >
                  {publisherContent}
                </Link>
              ) : (
                <div className="inline-flex items-center gap-2">
                  {publisherContent}
                </div>
              );
            })()}
            {publisherName && (
              <span className="text-gray-300 hidden sm:inline">|</span>
            )}
            <span>Published {formattedDate}</span>
            <span className="text-gray-300 hidden sm:inline">|</span>
            <span className="capitalize">
              {publication.network_type || "Neuroscience"} Network
            </span>
          </div>
        </header>

        {/* Two-Column Body: Abstract + Right Utility Rail */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left / Main Reading Column */}
          <div className="lg:col-span-8 px-5 py-6 sm:px-8 sm:py-7 flex flex-col justify-between gap-8 lg:border-r lg:border-borderColor/60">
            <section className="space-y-3.5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-descriptionColor">
                Abstract
              </h2>

              {isHtml ? (
                <div className="relative">
                  <div
                    className={cn(
                      "prose prose-sm sm:prose-base max-w-none text-headerColor/85 leading-[1.75]",
                      !isExpanded && isLongAbstract && "line-clamp-8",
                    )}
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(rawAbstract),
                    }}
                  />
                  {isLongAbstract && (
                    <button
                      type="button"
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="text-primaryColor hover:underline text-xs sm:text-sm font-semibold mt-3 inline-block cursor-pointer"
                    >
                      {isExpanded ? "Show Less" : "Read Full Abstract"}
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-sm sm:text-[15.5px] text-headerColor/85 leading-[1.78] space-y-4">
                  {isExpanded || !isLongAbstract ? (
                    <>
                      {paragraphs.map((para: string, idx: number) => (
                        <p key={idx} className="break-words">
                          {para}
                          {idx === paragraphs.length - 1 && isLongAbstract && (
                            <button
                              type="button"
                              onClick={() => setIsExpanded(false)}
                              className="text-primaryColor hover:underline font-semibold ml-1.5 cursor-pointer"
                            >
                              Show Less
                            </button>
                          )}
                        </p>
                      ))}
                    </>
                  ) : (
                    <>
                      {paragraphs.slice(0, 3).map((para: string, idx: number) => (
                        <p key={idx} className="break-words">
                          {para}
                          {idx === Math.min(2, paragraphs.length - 1) && (
                            <button
                              type="button"
                              onClick={() => setIsExpanded(true)}
                              className="text-primaryColor hover:underline font-semibold ml-1.5 cursor-pointer"
                            >
                              Read Full Abstract
                            </button>
                          )}
                        </p>
                      ))}
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Engagement Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-borderColor/60">
              <div className="flex items-center gap-4 sm:gap-5">
                <button
                  type="button"
                  disabled={isLiking}
                  onClick={handleLike}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer active:scale-95 disabled:opacity-60",
                    publication?.is_liked
                      ? "border-primaryColor/30 bg-primaryColor/10 text-primaryColor"
                      : "border-borderColor bg-white text-descriptionColor hover:border-primaryColor/40 hover:text-headerColor",
                  )}
                  title={publication?.is_liked ? "Unlike" : "Like"}
                >
                  <LikeIcon
                    className={`w-4 h-4 ${
                      publication?.is_liked
                        ? "text-primaryColor fill-primaryColor"
                        : "text-grayColor1"
                    }`}
                  />
                  <span>{(publication?.likes_count ?? 0).toLocaleString()}</span>
                </button>

                <div className="inline-flex items-center gap-1.5 text-descriptionColor text-xs sm:text-sm font-medium whitespace-nowrap">
                  <OpenEyeIcon className="w-4 h-4 text-descriptionColor shrink-0" />
                  <span>
                    {(publication?.views_count ?? 0).toLocaleString()} Views
                  </span>
                </div>
              </div>
            </footer>
          </div>

          {/* Right Sidebar: Access & Publication Details */}
          <aside className="lg:col-span-4 bg-[#FAFBFC] px-5 py-6 sm:px-6 sm:py-7 border-t lg:border-t-0 border-borderColor/60 space-y-6 rounded-b-xl sm:rounded-b-2xl lg:rounded-bl-none lg:rounded-r-2xl">
            {/* Full Text / External Source Actions */}
            {(hasAttachment || referenceHref) && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-descriptionColor">
                  Full Text &amp; Links
                </h3>

                {hasAttachment && (
                  <div className="rounded-xl bg-white border border-borderColor/70 p-3.5 space-y-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="shrink-0 mt-0.5">
                        <PdfIcon />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-xs sm:text-sm font-semibold text-headerColor line-clamp-2 break-words"
                          title={attachmentFileName}
                        >
                          {attachmentFileName}
                        </p>
                        {publication?.file_extension && (
                          <p className="text-[11px] uppercase font-medium text-descriptionColor mt-0.5">
                            {publication.file_extension} Document
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      href={attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primaryColor px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#03899c] transition-colors shadow-2xs cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Full Text</span>
                    </Link>
                  </div>
                )}

                {referenceHref && (
                  <Link
                    href={referenceHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-between gap-2 rounded-xl bg-white border border-borderColor/70 px-4 py-2.5 text-xs sm:text-sm font-semibold text-headerColor hover:border-primaryColor/50 hover:text-primaryColor transition-colors"
                  >
                    <span className="truncate">
                      View Source ({referenceHost})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-primaryColor" />
                  </Link>
                )}
              </div>
            )}

            {/* Key-Value Publication Specifications */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-descriptionColor">
                Publication Info
              </h3>
              <dl className="divide-y divide-borderColor/50 text-xs sm:text-sm border-y border-borderColor/50">
                <div className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="font-semibold text-headerColor shrink-0">Network</dt>
                  <dd className="font-medium text-descriptionColor capitalize text-right leading-snug">
                    {publication.network_type || "Neuroscience"}
                  </dd>
                </div>
                <div className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="font-semibold text-headerColor shrink-0">Category</dt>
                  <dd className="font-medium text-descriptionColor text-right leading-snug">
                    {categoryLabel}
                  </dd>
                </div>
                <div className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="font-semibold text-headerColor shrink-0">
                    Focus Areas
                  </dt>
                  <dd className="flex flex-wrap justify-end gap-1 text-right">
                    {(() => {
                      const focusItems = parsePublicationFocusList(
                        publication.publication_focus,
                        publication.publication_focuses,
                      );
                      if (focusItems.length === 0) {
                        return (
                          <span className="font-medium text-descriptionColor">
                            General
                          </span>
                        );
                      }
                      return focusItems.map((focus) => (
                        <span
                          key={focus}
                          className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-headerColor/85 leading-snug"
                        >
                          {focus}
                        </span>
                      ));
                    })()}
                  </dd>
                </div>
                <div className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="font-semibold text-headerColor shrink-0">Published</dt>
                  <dd className="font-medium text-descriptionColor text-right leading-snug">
                    {formattedDate}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </article>
    </div>
  );
}

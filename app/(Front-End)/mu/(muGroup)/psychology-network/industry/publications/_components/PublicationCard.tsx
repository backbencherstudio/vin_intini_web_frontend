"use client";

import {
  useAdvertisementsClickMutation,
  useAdvertisementsImpressionMutation,
} from "@/feature/slice/post/postSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import {
  getPublicationCategoryLabel,
  getPublicationPublisherMeta,
  getPublicationStatusBadgeClasses,
  getPublicationStatusLabel,
  parsePublicationFocusList,
} from "@/lib/publicationStatus";
import { PublicationDataType } from "@/lib/type";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";
import { ChevronRight, FileText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PublicationActionMenu from "./PublicationActionMenu";

interface PublicationCardProps {
  publication: PublicationDataType;
}

export const PublicationCard = ({ publication }: PublicationCardProps) => {
  const pathName = usePathname();
  const [publisherImgError, setPublisherImgError] = useState(false);
  const { data: myProfile } = useGetUserProfileQuery("profile");
  const currentUserId = myProfile?.user?.id;
  const isOwner = Boolean(
    currentUserId &&
      (publication?.creator_id || publication?.creator?.id) &&
      Number(currentUserId) ===
        Number(publication?.creator_id ?? publication?.creator?.id),
  );

  const isBoosted = Boolean(
    publication?.is_boosted ||
      publication?.is_sponsored ||
      publication?.boost_status === "active",
  );
  const isNewRelease = Boolean(
    publication?.is_new_release || publication?.badge === "New Release",
  );
  const adCampaignId = publication?.ad_campaign_id;

  const [sendImpression] = useAdvertisementsImpressionMutation();
  const [sendClick] = useAdvertisementsClickMutation();
  const cardRef = useRef<HTMLDivElement>(null);
  const impressionSentRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // IAB Viewable Impression Tracking (50% visibility for 1 continuous second)
  useEffect(() => {
    const element = cardRef.current;
    if (!element || impressionSentRef.current || !isBoosted || !adCampaignId) {
      return;
    }

    const clearVisibilityTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const isAtLeastHalfVisible = () => {
      const rect = element.getBoundingClientRect();
      const visibleWidth = Math.max(
        0,
        Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0),
      );
      const visibleHeight = Math.max(
        0,
        Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0),
      );
      const elementArea = rect.width * rect.height;

      return (
        document.visibilityState === "visible" &&
        elementArea > 0 &&
        (visibleWidth * visibleHeight) / elementArea >= 0.5
      );
    };

    const recordImpression = () => {
      if (impressionSentRef.current || !isAtLeastHalfVisible()) return;
      impressionSentRef.current = true;
      sendImpression({
        campaign_ids: [adCampaignId],
        placement: "publication_feed",
      })
        .unwrap()
        .catch((error) => {
          impressionSentRef.current = false;
          console.error(
            "Failed to record publication advertisement impression:",
            error,
          );
        });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry?.isIntersecting &&
          entry.intersectionRatio >= 0.5 &&
          !timerRef.current
        ) {
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            recordImpression();
          }, 1000);
        } else if (!entry?.isIntersecting || entry.intersectionRatio < 0.5) {
          clearVisibilityTimer();
        }
      },
      { threshold: 0.5 },
    );

    observer.observe(element);

    // Initial check in case the card is already in view upon loading
    if (isAtLeastHalfVisible() && !timerRef.current) {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        recordImpression();
      }, 1000);
    }

    const handleScroll = () => {
      if (
        isAtLeastHalfVisible() &&
        !timerRef.current &&
        !impressionSentRef.current
      ) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          recordImpression();
        }, 1000);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      clearVisibilityTimer();
    };
  }, [adCampaignId, isBoosted, sendImpression]);

  const handleLinkClick = () => {
    if (isBoosted && adCampaignId) {
      sendClick({
        id: adCampaignId,
        placement: "publication_feed",
      })
        .unwrap()
        .catch((err) => {
          console.error(
            "Failed to record publication advertisement click:",
            err,
          );
        });
    }
  };

  // Inside a network's publications list the detail page nests under it; anywhere else
  // (a company page, a publication's own detail page) use the publication's network.
  const detailHref = pathName?.endsWith("/industry/publications")
    ? `${pathName}/${publication.id}`
    : `/mu/${
        String(publication.network_type || "").toLowerCase() === "neuroscience"
          ? "neuroscience-network"
          : "psychology-network"
      }/industry/publications/${publication.id}`;

  const categoryLabel =
    publication.publication_type_label ||
    getPublicationCategoryLabel(publication.publication_type);
  const authors = Array.isArray(publication.authors)
    ? publication.authors.filter(Boolean)
    : [];
  const {
    name: publisherName,
    image: publisherImage,
    profileHref: publisherProfileHref,
  } = getPublicationPublisherMeta(publication);

  const publisherContent = publisherName ? (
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
          "font-medium text-headerColor truncate max-w-[180px] sm:max-w-[240px]",
          publisherProfileHref &&
            "group-hover/publisher:text-primaryColor group-hover/publisher:underline",
        )}
      >
        {publisherName}
      </span>
    </>
  ) : null;

  return (
    <article
      ref={cardRef}
      className="group w-full min-w-0 rounded-xl border border-borderColor/70 bg-white p-5 sm:p-6 shadow-2xs transition-all hover:border-primaryColor/40 hover:shadow-sm space-y-3.5"
    >
      {/* Editorial Eyebrow + Single Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wider min-w-0">
          <span className="text-primaryColor">{categoryLabel}</span>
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
                <span className="text-borderColor">•</span>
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
          {publication.is_boosted || publication.is_sponsored ? (
            <>
              <span className="text-borderColor">•</span>
              <span className="text-amber-600">Sponsored</span>
            </>
          ) : isNewRelease ? (
            <>
              <span className="text-borderColor">•</span>
              <span className="text-amber-600">New Release</span>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {publication.status && (
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0",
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

      {/* Full-Width Title, Scholarly Byline & Abstract */}
      <div className="space-y-1.5">
        <Link
          href={detailHref}
          onClick={handleLinkClick}
          className="block text-base sm:text-[18px] font-bold leading-snug tracking-[-0.01em] text-headerColor hover:text-primaryColor transition-colors break-words"
        >
          {publication.title}
        </Link>

        {authors.length > 0 && (
          <p className="text-xs sm:text-sm text-headerColor/80 leading-relaxed break-words">
            <span className="text-descriptionColor font-normal mr-1.5">By</span>
            <span className="font-medium">{authors.join(", ")}</span>
          </p>
        )}

        <p className="text-xs sm:text-sm font-normal leading-relaxed text-descriptionColor line-clamp-2 break-words pt-0.5">
          {publication.short_abstract || publication.abstract}
        </p>
      </div>

      {/* Bottom Metadata & Action Row */}
      <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-borderColor/50">
        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1.5 text-xs text-descriptionColor min-w-0">
          {publisherContent &&
            (publisherProfileHref ? (
              <Link
                href={publisherProfileHref}
                className="group/publisher inline-flex items-center gap-1.5 transition-colors min-w-0"
              >
                {publisherContent}
              </Link>
            ) : (
              <div className="inline-flex items-center gap-1.5 min-w-0">
                {publisherContent}
              </div>
            ))}

          {publisherContent && publication.created_at && (
            <span className="text-gray-300">•</span>
          )}

          {publication.created_at && (
            <span>{dayjs(publication.created_at).format("DD MMM YYYY")}</span>
          )}

          {publication.network_type && (
            <>
              <span className="text-gray-300">•</span>
              <span className="capitalize">{publication.network_type}</span>
            </>
          )}

          {publication.attachment_url && (
            <>
              <span className="text-gray-300">•</span>
              <span className="inline-flex items-center gap-1 font-medium text-headerColor/75 uppercase">
                <FileText className="h-3.5 w-3.5 text-descriptionColor" />
                <span>{publication.file_extension || "PDF"}</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 ml-auto shrink-0">
          <Link
            href={detailHref}
            onClick={handleLinkClick}
            className="inline-flex items-center gap-1 text-xs sm:text-sm text-primaryColor hover:underline font-semibold transition-transform group-hover:translate-x-0.5"
          >
            <span>Read Publication</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
};

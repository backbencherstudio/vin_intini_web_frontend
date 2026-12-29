"use client";

import AdvertismentViewModal from "@/app/(Front-End)/mu/(pro-industry)/_component/advertisements/AdvertismentViewModal";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import {
  useFollowIndustryMutation,
  useLikebyIndustryProductMutation,
} from "@/feature/slice/jobs/industrySlice";
import { useLikeSinglePublicationMutation } from "@/feature/slice/jobs/publicationSlice";
import {
  useAdvertisementsClickMutation,
  useAdvertisementsImpressionMutation,
} from "@/feature/slice/post/postSlice";
import emptyImage from "@/public/empty_user.jpg";
import { LikeIcon, OpenEyeIcon } from "@/public/svgIcons/Icons";
import fallbackProductImage from "@/public/xray.jpg";
import { ExternalLink, FileText } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type SponsoredAd = {
  id: string | number;
  ad_campaign_id: number;
  ad_type?: string;
  badge?: string;
  product_id?: number;
  publication_id?: string | number;
  product_code?: string;
  product_name?: string;
  title?: string;
  description?: string;
  image_url?: string;
  destination_url?: string;
  destination_domain?: string;
  cta_text?: string;
  likes_count?: number;
  views_count?: number;
  is_liked?: boolean;
  company?: { name?: string; logo?: string; tagline?: string };
  industry?: {
    id?: number;
    name?: string;
    logo?: string;
    tagline?: string;
    is_following?: boolean;
    has_verified_badge?: boolean;
  } | null;
  creator?: {
    id?: number;
    name?: string;
    username?: string | null;
    title?: string | null;
    profile_image?: string | null;
    has_verified_badge?: boolean;
  } | null;
  network_type?: string | null;
  section_name?: string;
  category_name?: string;
  tags?: string[];
  is_new_release?: boolean;
};

/** Wide images keep their shape; square and tall ones are shown whole in a square frame. */
const MAX_IMAGE_RATIO = 1.91;
const MIN_IMAGE_RATIO = 1;
const VISIBLE_TAGS = 3;
/** Keeps a square picture from filling the whole screen on a desktop feed. */
const MAX_FRAME_HEIGHT = 480;
/** A small picture may grow this much at most, so it stays sharp. */
const MAX_UPSCALE = 1.5;

function PostAddedCard({
  ad,
  priority = false,
}: {
  ad: SponsoredAd;
  priority?: boolean;
}) {
  const router = useRouter();
  const cardRef = useRef<HTMLElement | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [viewsCount, setViewsCount] = useState(Number(ad.views_count || 0));
  const isPublication =
    ad.ad_type === "publication" || Boolean(ad.publication_id);
  const publicationHref = ad.product_id
    ? `/mu/${
        String(ad.network_type || "").toLowerCase() === "neuroscience"
          ? "neuroscience-network"
          : "psychology-network"
      }/industry/publications/${ad.product_id}`
    : null;
  const impressionSentRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasUserScrolledRef = useRef(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLiked, setIsLiked] = useState(Boolean(ad.is_liked));
  const [likesCount, setLikesCount] = useState(ad.likes_count || 0);
  const [companyLogo, setCompanyLogo] = useState(
    ad.industry?.logo || ad.creator?.profile_image || emptyImage,
  );
  const [productImage, setProductImage] = useState(
    ad.image_url || fallbackProductImage,
  );
  // The frame follows the image's own shape once it has loaded, so nothing is cropped.
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(
    null,
  );
  const imageRatio = imageSize
    ? Math.min(MAX_IMAGE_RATIO, Math.max(MIN_IMAGE_RATIO, imageSize.w / imageSize.h))
    : MAX_IMAGE_RATIO;
  const [sendClick] = useAdvertisementsClickMutation();
  const [sendImpression] = useAdvertisementsImpressionMutation();
  const [likeIndustryProduct] = useLikebyIndustryProductMutation();
  const [likeSinglePublication] = useLikeSinglePublicationMutation();
  const [followIndustry, { isLoading: isFollowingIndustry }] =
    useFollowIndustryMutation();
  const [isFollowing, setIsFollowing] = useState(
    Boolean(ad.industry?.is_following),
  );
  const description = ad.description || "";
  const shortDescription =
    description.length > 180 ? `${description.slice(0, 180)}...` : description;

  useEffect(() => {
    setIsLiked(Boolean(ad.is_liked));
    setLikesCount(ad.likes_count || 0);
    setCompanyLogo(ad.industry?.logo || ad.creator?.profile_image || emptyImage);
    setProductImage(ad.image_url || fallbackProductImage);
    setIsFollowing(Boolean(ad.industry?.is_following));
    setViewsCount(Number(ad.views_count || 0));
  }, [
    ad.views_count,
    ad.industry?.logo,
    ad.creator?.profile_image,
    ad.image_url,
    ad.is_liked,
    ad.likes_count,
    ad.industry?.is_following,
  ]);

  useEffect(() => {
    const element = cardRef.current;
    if (!element || impressionSentRef.current) return;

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

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!hasUserScrolledRef.current) {
          clearVisibilityTimer();
          return;
        }

        if (
          entry?.isIntersecting &&
          entry.intersectionRatio >= 0.5 &&
          !timerRef.current
        ) {
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            if (impressionSentRef.current || !isAtLeastHalfVisible()) return;
            impressionSentRef.current = true;
            sendImpression({
              campaign_ids: [ad.ad_campaign_id],
              placement: "newsfeed",
            })
              .unwrap()
              .catch((error) => {
                impressionSentRef.current = false;
                console.error(
                  "Failed to record advertisement impression:",
                  error,
                );
              });
          }, 1000);
        } else if (!entry?.isIntersecting || entry.intersectionRatio < 0.5) {
          clearVisibilityTimer();
        }
      },
      { threshold: 0.5 },
    );

    const handleScroll = () => {
      if (hasUserScrolledRef.current) return;
      hasUserScrolledRef.current = true;
      observer.unobserve(element);
      observer.observe(element);
    };

    observer.observe(element);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      clearVisibilityTimer();
    };
  }, [ad.ad_campaign_id, sendImpression]);

  /** Opening the details counts as an ad click too (the server ignores repeats within 30 s). */
  const openDetails = (event: React.MouseEvent) => {
    event.preventDefault();
    if (!ad.product_id || (isPublication && !publicationHref)) {
      void openDestination(event);
      return;
    }
    sendClick({ id: ad.ad_campaign_id, placement: "newsfeed" })
      .unwrap()
      .catch((error) =>
        console.error("Failed to record advertisement click:", error),
      );
    if (isPublication && publicationHref) {
      router.push(publicationHref);
    } else {
      setDetailsOpen(true);
    }
  };

  const openDestination = async (event: React.MouseEvent) => {
    event.preventDefault();
    try {
      const response = await sendClick({
        id: ad.ad_campaign_id,
        placement: "newsfeed",
      }).unwrap();
      const url = response?.data?.destination_url || ad.destination_url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Failed to record advertisement click:", error);
      if (ad.destination_url) {
        window.open(ad.destination_url, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleLike = async (event?: React.MouseEvent) => {
    event?.stopPropagation();
    if (!ad.product_id) return;

    const previousLiked = isLiked;
    const previousCount = likesCount;
    setIsLiked(!previousLiked);
    setLikesCount(
      previousLiked ? Math.max(0, previousCount - 1) : previousCount + 1,
    );

    try {
      if (ad.ad_type === "publication" || Boolean(ad.publication_id)) {
        await likeSinglePublication(
          ad.product_id || (ad.publication_id as any),
        ).unwrap();
      } else {
        await likeIndustryProduct(ad.product_id).unwrap();
      }
    } catch (error) {
      setIsLiked(previousLiked);
      setLikesCount(previousCount);
      console.error("Failed to like sponsored item:", error);
    }
  };

  const handleFollow = async () => {
    if (!ad.industry?.id || isFollowing || isFollowingIndustry) return;
    try {
      await followIndustry({ id: ad.industry.id }).unwrap();
      setIsFollowing(true);
    } catch (error) {
      console.error("Failed to follow industry:", error);
    }
  };

  return (
    <article
      ref={cardRef}
      className="overflow-hidden rounded-xl border border-borderColor bg-white"
    >
      <div className="flex items-start justify-between gap-3 p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`h-12 w-12 overflow-hidden border border-borderColor bg-gray-50 shrink-0 ${
              !ad.industry?.id && ad.creator ? "rounded-full" : "rounded-lg"
            }`}
          >
            <Image
              src={companyLogo}
              alt={ad.industry?.name || ad.creator?.name || "Advertiser"}
              width={96}
              height={96}
              className="h-full w-full object-cover"
              unoptimized
              onError={() => setCompanyLogo(emptyImage)}
            />
          </div>
          <div className="min-w-0">
            {ad.industry?.id ? (
              <div className="flex min-w-0 items-center gap-1">
                <Link
                  href={`/mu/industry/${ad.industry.id}`}
                  className="truncate font-semibold text-slate-900 hover:text-primaryColor hover:underline"
                >
                  {ad.industry.name || "Sponsored"}
                </Link>
                <VerifiedBadge show={ad.industry.has_verified_badge} />
              </div>
            ) : ad.creator ? (
              <div className="flex min-w-0 items-center gap-1">
                <Link
                  href={`/mu/profile/${ad.creator.username || ad.creator.id}`}
                  className="truncate font-semibold text-slate-900 hover:text-primaryColor hover:underline"
                >
                  {ad.creator.name || "Sponsored"}
                </Link>
                <VerifiedBadge show={ad.creator.has_verified_badge} />
              </div>
            ) : (
              <span className="truncate font-semibold text-slate-900">
                Sponsored
              </span>
            )}
            <p className="mt-0.5 truncate text-xs text-slate-500">
              <span className="font-medium text-slate-600">Promoted</span>
              {(ad.industry?.tagline || ad.creator?.title) && (
                <>
                  <span className="mx-1" aria-hidden="true">
                    ·
                  </span>
                  {ad.industry?.tagline || ad.creator?.title}
                </>
              )}
            </p>
          </div>
        </div>
        {ad.industry?.id && (
          <button
            type="button"
            onClick={handleFollow}
            disabled={isFollowing || isFollowingIndustry}
            className="h-8 shrink-0 cursor-pointer rounded-full border border-primaryColor px-3.5 text-sm font-medium text-primaryColor transition hover:bg-primaryColor hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFollowingIndustry
              ? "Updating..."
              : isFollowing
                ? "Following"
                : "Follow"}
          </button>
        )}
      </div>

      {description && (
        <div className="px-3 pb-3">
          <div className="text-sm leading-6 text-headerColor">
            {isExpanded ? description : shortDescription}
            {description.length > 180 && (
              <button
                type="button"
                onClick={() => setIsExpanded((expanded) => !expanded)}
                className="ml-1 font-medium text-primaryColor"
              >
                {isExpanded ? "see less" : "see more"}
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={openDetails}
        aria-label={`See details: ${ad.product_name || ad.title || "sponsored item"}`}
        className="block w-full text-left cursor-pointer"
      >
        {ad.image_url && !ad.image_url.toLowerCase().endsWith(".pdf") ? (
          <div
            className="relative w-full overflow-hidden border-y border-borderColor bg-slate-100"
            style={{
              aspectRatio: imageRatio,
              maxHeight: imageSize
                ? Math.min(MAX_FRAME_HEIGHT, imageSize.h * MAX_UPSCALE)
                : MAX_FRAME_HEIGHT,
            }}
          >
            {/* A soft blur of the same picture fills the frame around a small or square image. */}
            <Image
              src={productImage}
              alt=""
              aria-hidden="true"
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              className="scale-110 object-cover opacity-60 blur-2xl"
              unoptimized
            />
            <Image
              src={productImage}
              alt={ad.product_name || ad.title || "Sponsored item"}
              width={1200}
              height={1200}
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              sizes="(max-width: 768px) 100vw, 600px"
              // Fits the frame without cropping; a small picture grows at most 1.5x.
              style={
                imageSize
                  ? {
                      maxWidth: `min(100%, ${imageSize.w * MAX_UPSCALE}px)`,
                      maxHeight: `min(100%, ${imageSize.h * MAX_UPSCALE}px)`,
                    }
                  : undefined
              }
              className="absolute inset-0 h-full w-full m-auto object-contain"
              unoptimized
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (!naturalWidth || !naturalHeight) return;
                setImageSize({ w: naturalWidth, h: naturalHeight });
              }}
              onError={() => setProductImage(fallbackProductImage)}
            />
          </div>
        ) : (
          <div className="w-full aspect-[2.4/1] bg-gradient-to-r from-teal-500/10 via-teal-500/5 to-cyan-500/10 border-y border-borderColor p-6 flex flex-col justify-center items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-white shadow-xs border border-borderColor flex items-center justify-center text-primaryColor mb-2.5">
              <FileText className="w-6 h-6 text-primaryColor" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primaryColor bg-primaryColor/10 px-2.5 py-0.5 rounded-full mb-1">
              Research Publication
            </span>
            <h3 className="font-bold text-headerColor text-base sm:text-lg max-w-lg line-clamp-2 px-4">
              {ad.product_name || ad.title}
            </h3>
          </div>
        )}
      </button>

      <div className="p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={openDetails}
              className="line-clamp-2 cursor-pointer text-left text-[15px] font-semibold leading-snug text-slate-900 hover:text-primaryColor"
            >
              {ad.product_name || ad.title}
            </button>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {ad.destination_domain ||
                (ad.ad_type === "publication"
                  ? "Research Publication"
                  : "Product")}
              {(ad.section_name || ad.category_name) && (
                <>
                  <span className="mx-1" aria-hidden="true">
                    ·
                  </span>
                  {[ad.section_name, ad.category_name]
                    .filter(Boolean)
                    .join(" · ")}
                </>
              )}
              {ad.is_new_release && (
                <span className="ml-1.5 font-medium text-orange-600">New</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openDestination}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-primaryColor px-4 py-2 text-xs font-semibold text-white transition hover:bg-primaryColor/90"
          >
            {ad.cta_text ||
              (ad.ad_type === "publication"
                ? "View Publication"
                : "View Product")}
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        {ad.tags && ad.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {ad.tags.slice(0, VISIBLE_TAGS).map((tag) => (
              <span
                key={tag}
                className="max-w-[12rem] truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600"
              >
                #{tag}
              </span>
            ))}
            {ad.tags.length > VISIBLE_TAGS && (
              <span
                className="text-xs text-slate-500"
                title={ad.tags.slice(VISIBLE_TAGS).map((t) => `#${t}`).join(" ")}
              >
                +{ad.tags.length - VISIBLE_TAGS}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-borderColor px-3 py-2">
        <button
          type="button"
          onClick={handleLike}
          aria-pressed={isLiked}
          className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition hover:bg-slate-50 ${
            isLiked ? "text-primaryColor" : "text-slate-600"
          }`}
        >
          <LikeIcon className="h-[18px] w-[18px]" />
          {isLiked ? "Liked" : "Like"}
          {likesCount > 0 && (
            <span className="font-normal text-slate-500">· {likesCount}</span>
          )}
        </button>
        <div className="flex items-center gap-1.5 px-2 text-xs text-slate-500">
          <OpenEyeIcon className="h-4 w-4" />
          {viewsCount} {viewsCount === 1 ? "view" : "views"}
        </div>
      </div>

      {!isPublication && ad.product_id && (
        <AdvertismentViewModal
          open={detailsOpen}
          setOpen={setDetailsOpen}
          adId={ad.product_id}
          is_owner={false}
          isLiked={isLiked}
          likesCount={likesCount}
          onToggleLike={() => void handleLike()}
          onViewsUpdated={setViewsCount}
        />
      )}
    </article>
  );
}

export default PostAddedCard;

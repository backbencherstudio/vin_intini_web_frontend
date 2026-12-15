"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import {
  useClearNotificationsMutation,
  useGetNotificationsQuery,
  useUpdateNotificationReadStatusMutation,
} from "@/feature/slice/notifications/notificationSlice";
import {
  type NotificationItem,
  resolveNotificationHref,
} from "@/lib/notificationUtils";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, BellOff, Eye } from "lucide-react";
import { calculateTime } from "./_components/CalculateTime";
import NotificationSkeleton from "./_components/NotificationSkeleton";
import toast from "react-hot-toast";

function cleanText(text?: string | null): string {
  if (!text) return "";
  return text
    .replace(/mindunite admin/gi, "Mind Unite Team")
    .replace(/mind unite admin/gi, "Mind Unite Team")
    .replace(/approved and published/gi, "approved and activated")
    .replace(/from rejected to published/gi, "from Rejected to Active")
    .replace(/to published/gi, "to Active")
    .replace(/\bpublished\b(?!\s+(?:a|an|new|in|on|the)\b)/gi, "Active")
    .replace(/to reviewing/gi, "to In Review")
    .replace(/to interviewed/gi, "to Interview")
    .replace(/to acceptance/gi, "to Hired")
    .replace(/to offering/gi, "to Offered")
    .replace(/to reject\b/gi, "to Rejected")
    .replace(/\(on_site\)/gi, "(On-site)")
    .replace(/\(part_time\)/gi, "(Part-time)")
    .replace(/\(full_time\)/gi, "(Full-time)");
}

/**
 * Shows which post an admin moderated, so the author can recognise it even
 * after it has been hidden or removed.
 */
function PostModerationDetails({ data }: { data: NotificationItem["data"] }) {
  const preview = data?.post_preview;
  const mediaLabel = preview?.media_count
    ? `${preview.media_count} ${preview.media_kind === "video" ? "media file" : "photo"}${preview.media_count > 1 ? "s" : ""}`
    : null;
  const meta = [
    preview?.created_at_formatted ? `Posted ${preview.created_at_formatted}` : null,
    preview?.context_name
      ? `${preview.post_type === "company" ? "on" : "in"} ${preview.context_name}`
      : null,
    mediaLabel,
  ].filter(Boolean);

  return (
    <div className="mt-2 space-y-2">
      {preview && (preview.excerpt || preview.thumbnail_url || meta.length > 0) && (
        <div className="flex max-w-md items-center gap-3 rounded-lg border border-borderColor/70 bg-white p-2">
          {preview.thumbnail_url && (
            <Image
              src={preview.thumbnail_url}
              alt="Your post"
              width={48}
              height={48}
              unoptimized
              className="h-12 w-12 shrink-0 rounded-md object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="line-clamp-2 text-xs text-headerColor">
              {preview.excerpt || (
                <span className="italic text-descriptionColor">
                  {preview.media_kind === "video" ? "Video post" : preview.media_kind === "photo" ? "Photo post" : "Post"} without a caption
                </span>
              )}
            </p>
            {meta.length > 0 && (
              <p className="mt-0.5 truncate text-[11px] text-descriptionColor">{meta.join(" · ")}</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

function NotificationRow({ item }: { item: NotificationItem }) {
  const router = useRouter();
  const rawType = item?.type || item?.data?.type || "";

  // Identify special notification classes
  const isJobNotification =
    rawType.includes("Job") ||
    Boolean(item?.data?.job_id) ||
    Boolean(item?.data?.job_title);

  const isJobRejected =
    isJobNotification &&
    (rawType === "JobRejectedNotification" ||
      item?.data?.status === "rejected");

  const isJobRestored =
    isJobNotification &&
    (rawType === "JobStatusUpdatedNotification" ||
      item?.data?.previous_status === "rejected");

  const isAdminCreatedJob =
    isJobNotification && rawType === "AdminCreatedJobNotification";

  const isJobApplicationUpdated =
    isJobNotification &&
    (rawType === "JobApplicationStatusUpdatedNotification" ||
      (item?.data?.message || "").includes("updated your application"));

  const isProductNotification =
    !isJobNotification &&
    (rawType.includes("Product") ||
      Boolean(item?.data?.product_id) ||
      Boolean(item?.data?.product_name));

  const isProductRejected =
    isProductNotification &&
    (rawType === "ProductRejectedNotification" ||
      item?.data?.status === "rejected");

  const isProductRestored =
    isProductNotification &&
    (rawType === "ProductStatusUpdatedNotification" ||
      item?.data?.previous_status === "rejected");

  const targetHref = resolveNotificationHref(item);

  // "Someone viewed your profile" and the weekly digest have no person to show.
  const isProfileViewAlert =
    rawType === "ProfileViewsDigestNotification" ||
    (rawType === "ProfileViewedNotification" &&
      !item?.data?.sender_id);

  const rawSender =
    item?.data?.sender_name ||
    item?.data?.industry_name ||
    item?.data?.acceptor_name ||
    item?.data?.applicant_name ||
    "";

  const isAdminOrSystem =
    !rawSender ||
    rawSender.toLowerCase().includes("admin") ||
    rawSender.toLowerCase().includes("mindunite") ||
    rawSender.toLowerCase().includes("mind unite") ||
    rawType.toLowerCase().includes("admin") ||
    rawType.toLowerCase().includes("system") ||
    rawType.includes("JobStatus") ||
    rawType.includes("JobRejected") ||
    rawType.includes("ProductStatus") ||
    rawType.includes("ProductRejected");

  const displaySender = isAdminOrSystem ? "Mind Unite Team" : rawSender;

  // Sender profile link
  const senderProfileHref = (() => {
    // When a job application status is updated, clicking the industry title must take the candidate directly to their application
    if (isJobApplicationUpdated) {
      return targetHref;
    }
    if (
      rawType !== "JobApplicationReceivedNotification" &&
      (item?.data?.industry_id || item?.data?.industry_slug)
    ) {
      return `/mu/industry/${item.data.industry_id || item.data.industry_slug}`;
    }
    const targetUsername =
      item?.data?.sender_username || item?.data?.inviter_username;
    if (targetUsername) return `/mu/profile/${targetUsername}`;
    if (item?.data?.sender_id) return `/mu/profile/${item.data.sender_id}`;
    return null;
  })();

  const isNegative = isProductRejected || isJobRejected;
  const isPositive =
    isProductRestored ||
    isJobRestored ||
    isAdminCreatedJob ||
    isJobApplicationUpdated;

  return (
    <article
      onClick={() => {
        if (targetHref) {
          router.push(targetHref);
        }
      }}
      className="relative flex items-center justify-between gap-3 border-b border-borderColor/60 px-3 py-4 md:px-5 hover:bg-slate-50/80 transition-colors cursor-pointer rounded-xl group"
    >
      <div className="flex items-start gap-3 md:gap-4 min-w-0">
        {/* Avatar / Icon Container */}
        <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden border border-borderColor/50 flex items-center justify-center bg-bgColor">
          {isProfileViewAlert ? (
            <div className="w-full h-full bg-[#e8f8f9] text-primaryColor flex items-center justify-center">
              <Eye className="w-5 h-5 text-primaryColor" />
            </div>
          ) : isAdminOrSystem ? (
            <div
              className="w-full h-full bg-[#e8f8f9] text-primaryColor flex items-center justify-center"
              title="Mind Unite Official Notification"
            >
              <ShieldCheck className="w-5 h-5 text-primaryColor" />
            </div>
          ) : item?.data?.sender_profile_image_url ||
            item?.data?.acceptor_profile_image_url ||
            item?.data?.applicant_profile_url ? (
            <Image
              src={
                item?.data?.sender_profile_image_url ||
                item?.data?.acceptor_profile_image_url ||
                item?.data?.applicant_profile_url ||
                ""
              }
              alt={displaySender}
              width={40}
              height={40}
              className="rounded-full w-full h-full object-cover"
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center text-white font-bold text-sm ${
                isNegative
                  ? "bg-rose-600"
                  : isPositive
                    ? "bg-emerald-600"
                    : "bg-primaryColor"
              }`}
            >
              {displaySender.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Notification Content */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {senderProfileHref ? (
              <Link
                href={senderProfileHref}
                onClick={(e) => e.stopPropagation()}
                className="font-bold text-headerColor hover:text-primaryColor transition-colors"
              >
                {displaySender}
              </Link>
            ) : (
              <span className="font-bold text-headerColor">
                {displaySender}
              </span>
            )}
          </div>

          <p className="text-sm leading-snug text-headerColor mt-0.5 group-hover:text-black transition-colors">
            <span className="font-normal">
              {rawType === "NewPostCreatedNotification"
                ? item?.data?.message || "published a new post"
                : cleanText(item?.data?.message)}
            </span>
          </p>

          {rawType === "PostModeratedNotification" && (
            <PostModerationDetails data={item.data} />
          )}

          {rawType === "GroupModerationNotification" && item?.data?.reason && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              Reason: <span className="font-normal">{cleanText(item.data.reason)}</span>
            </p>
          )}

          {rawType === "AppealDecidedNotification" && item?.data?.description && (
            <p className="mt-1 text-xs text-descriptionColor">
              <span className="font-medium">Moderator response:</span> {cleanText(item.data.description)}
            </p>
          )}

          {isJobRejected &&
            (item?.data?.rejection_reason || item?.data?.description) && (
              <p className="text-xs text-rose-600 mt-1 font-medium">
                Reason:{" "}
                <span className="font-normal">
                  {cleanText(
                    (
                      item?.data?.rejection_reason ||
                      item?.data?.description ||
                      ""
                    ).replace(/^Reason:\s*/i, "")
                  )}
                </span>
              </p>
            )}
        </div>
      </div>

      {item?.created_at && (
        <p className="shrink-0 pt-0.5 text-xs text-descriptionColor whitespace-nowrap self-start">
          {calculateTime(item?.created_at)}
        </p>
      )}
    </article>
  );
}

const NOTIFICATIONS_PAGE_SIZE = 20;

/** An older page of notifications, added below the first page with "Show more". */
function NotificationPageChunk({
  page,
  isLastLoadedPage,
  onLoadMore,
}: {
  page: number;
  isLastLoadedPage: boolean;
  onLoadMore: () => void;
}) {
  const { data, isLoading, isFetching } = useGetNotificationsQuery({
    page,
    limit: NOTIFICATIONS_PAGE_SIZE,
  });
  const items: NotificationItem[] = Array.isArray(data?.data) ? data.data : [];

  if (isLoading) {
    return <NotificationSkeleton />;
  }

  return (
    <>
      {items.map((item) => (
        <NotificationRow key={item.id} item={item} />
      ))}
      {isLastLoadedPage && (
        <ShowMoreNotifications
          hasMore={Number(data?.current_page ?? page) < Number(data?.last_page ?? 0)}
          isFetching={isFetching}
          onLoadMore={onLoadMore}
        />
      )}
    </>
  );
}

function ShowMoreNotifications({
  hasMore,
  isFetching,
  onLoadMore,
}: {
  hasMore: boolean;
  isFetching: boolean;
  onLoadMore: () => void;
}) {
  if (!hasMore) return null;

  return (
    <div className="flex justify-center pt-4">
      <button
        type="button"
        disabled={isFetching}
        onClick={onLoadMore}
        className="rounded-full border border-primaryColor px-5 py-2 text-sm font-semibold text-primaryColor transition-all hover:bg-primaryColor hover:text-white disabled:opacity-60 cursor-pointer"
      >
        Show more
      </button>
    </div>
  );
}

function NotificationPage() {
  const { data, isLoading, isFetching } = useGetNotificationsQuery({
    page: 1,
    limit: NOTIFICATIONS_PAGE_SIZE,
  });
  const [extraPages, setExtraPages] = useState(0);
  const [markAsRead] = useUpdateNotificationReadStatusMutation();
  const [clearNotifications, { isLoading: isClearing }] =
    useClearNotificationsMutation();
  const lastMarkedUnreadIdRef = useRef<string | null>(null);

  const notifications: NotificationItem[] = Array.isArray(data?.data)
    ? data.data
    : [];

  useEffect(() => {
    const list: NotificationItem[] = Array.isArray(data?.data) ? data.data : [];
    const latestUnread = list.find((item) => !item.is_read && !item.read_at);
    if (!latestUnread) return;
    if (lastMarkedUnreadIdRef.current === latestUnread.id) return;

    lastMarkedUnreadIdRef.current = latestUnread.id;
    markAsRead("mark-all-as-read");
  }, [data, markAsRead]);

  if (isLoading) {
    return <NotificationSkeleton />;
  }

  const handleClear = async () => {
    try {
      await clearNotifications(undefined).unwrap();
      toast.success("All notifications cleared successfully!");
    } catch (error) {
      console.error("Error clearing notifications:", error);
    }
  };

  return (
    <section className="w-full bg-white px-3 pb-12 pt-4 md:px-4">
      <div className="flex items-center justify-between ">
        <h1 className="text-lg font-semibold leading-tight text-headerColor">
          Notifications
        </h1>
        {notifications.length > 0 && (
          <ButtonReuseable
            title="Clear All"
            onClick={handleClear}
            loading={isClearing}
            sendingMsg={"clearing..."}
            className="py-2! text-sm! bg-primaryColor!"
          />
        )}
      </div>

      <div className="mt-4 border-t border-borderColor">
        {notifications.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center text-descriptionColor">
            <div className="w-14 h-14 rounded-full bg-bgColor flex items-center justify-center mb-3 text-gray-400">
              <BellOff className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-headerColor mb-1">
              No notifications yet
            </p>
            <p className="text-xs sm:text-sm text-grayColor1 max-w-sm">
              We&apos;ll notify you when you receive application updates, connection requests, or new activities.
            </p>
          </div>
        ) : (
          <>
            {notifications.map((item: NotificationItem) => (
              <NotificationRow key={item.id} item={item} />
            ))}
            {Array.from({ length: extraPages }, (_, index) => (
              <NotificationPageChunk
                key={index + 2}
                page={index + 2}
                isLastLoadedPage={index + 1 === extraPages}
                onLoadMore={() => setExtraPages((count) => count + 1)}
              />
            ))}
            {extraPages === 0 && (
              <ShowMoreNotifications
                hasMore={Number(data?.current_page ?? 1) < Number(data?.last_page ?? 0)}
                isFetching={isFetching}
                onLoadMore={() => setExtraPages(1)}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default NotificationPage;

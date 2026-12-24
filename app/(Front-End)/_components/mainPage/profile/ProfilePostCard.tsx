import { usePostToggleLikeMutation } from "@/feature/slice/post/likeSlice";
import { PostFeedType } from "@/lib/type";
import { formatContentForDisplay, formatPostDate } from "@/lib/utils";
import Image from "next/image";

import emptyImage from "@/public/empty_user.jpg";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import PostAction from "../post/PostAction";
import ProfileImagRender from "./ProfileImagRender";

type PostCardProps = {
  post?: PostFeedType;
  userId?: string | number;
  meta?: any;
};

function PostCard({ post, meta }: PostCardProps) {
  const { user, media } = post || {};
  const mediaItems = media ?? [];

  const [isLiked, setIsLiked] = useState(Boolean(post?.liked_by_me));
  const [postToggleLike] = usePostToggleLikeMutation();
  const likedByMe = Boolean(post?.liked_by_me);
  const likesCount = Math.max(
    0,
    (post?.total_like || 0) + (isLiked === likedByMe ? 0 : isLiked ? 1 : -1),
  );

  const handleLikeClick = async () => {
    const newLikedStatus = !isLiked;
    setIsLiked(newLikedStatus);
    try {
      await postToggleLike({
        postId: post?.id ?? "",
      }).unwrap();
    } catch {
      setIsLiked(!newLikedStatus);
    }
  };

  const displayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    "Mind Unite Member";

  const [isExpanded, setIsExpanded] = useState(false);
  const [shouldShowButton, setShouldShowButton] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const rawDescription = post?.description || (post as any)?.content || "";
  const formattedHtml = formatContentForDisplay(rawDescription);

  useEffect(() => {
    setIsExpanded(false);
  }, [post?.id, rawDescription]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const checkOverflow = () => {
      if (!isExpanded) {
        if (el.scrollHeight > el.clientHeight + 2) {
          setShouldShowButton(true);
        } else {
          setShouldShowButton(false);
        }
      }
    };

    checkOverflow();
    const timer = setTimeout(checkOverflow, 60);
    window.addEventListener("resize", checkOverflow);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", checkOverflow);
    };
  }, [rawDescription, isExpanded]);

  const toggleExpanded = () => {
    setIsExpanded((prev) => !prev);
  };
  return (
    <article className="rounded-xl h-full flex flex-col justify-between border border-borderColor p-2.5 md:p-3 overflow-hidden">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="h-10 w-10 shrink-0 rounded-full">
              <Image
                src={user?.profile_image_url || emptyImage}
                alt="Profile"
                width={80}
                height={80}
                unoptimized
                className="rounded-full w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1">
                <h4 className="truncate text-base font-semibold leading-7 text-headerColor">
                  {displayName}
                </h4>
                <VerifiedBadge show={user?.has_verified_badge} />
              </div>
              <p className="line-clamp-1 text-sm leading-5 text-descriptionColor">
                {user?.title || "CEO & Founder, Mind Unite"}
              </p>
              <p className="text-[14px] leading-5 text-grayColor1">
                {formatPostDate(post?.created_at || new Date().toISOString())}
              </p>
            </div>
          </div>

          <PostAction post={post} meta={meta} />
        </div>

        {rawDescription && (
          <div className="mt-4 space-y-1">
            <div
              ref={contentRef}
              className={` text-[16px] leading-7 text-headerColor/85 [&_p]:min-h-6 wrap-break-word overflow-hidden ${
                !isExpanded ? "line-clamp-4" : ""
              }`}
              dangerouslySetInnerHTML={{
                __html: formattedHtml,
              }}
            />
            {shouldShowButton && (
              <button
                type="button"
                onClick={toggleExpanded}
                className="text-sm font-semibold text-primaryColor hover:underline cursor-pointer"
              >
                {isExpanded ? "See less" : "See more"}
              </button>
            )}
          </div>
        )}
        <div className="mt-3">
          <ProfileImagRender
            mediaItems={mediaItems}
            post={post}
            isLiked={isLiked}
            likesCount={likesCount}
            onToggleLike={handleLikeClick}
          />
        </div>
      </div>
      <div>
        <div className="flex justify-between py-1 text-sm font-semibold text-headerColor">
          <p>{`${likesCount} likes`}</p>
          <p>{`${post?.total_comment || 0} comments`}</p>
        </div>
        <div className="mt-2 -mx-2.5 md:-mx-3 border-t text-center text-primaryColor text-base font-semibold border-borderColor pt-2 px-2.5 md:px-3">
          <Link href={post?.id ? `/mu/post/${post.id}` : "#"} className="no-underline">
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export default PostCard;

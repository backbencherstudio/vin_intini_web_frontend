"use client";

import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { fetchWrapper } from "@/lib/fetch-wrapper";
import {
  subscribeNewsfeedChannel,
  subscribeUserChannel,
} from "@/lib/userChannel";
import emptyImage from "@/public/empty_user.jpg";
import { ArrowUp, Loader2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PostCard from "./PostCard";
import PostCardSkleton from "./PostCardSkleton";
import PostAddedCard from "./PostAddedCard";

type Props = {
  initialData: any;
  initialUrl?: string;
  limit?: number;
  emptyMessage?: string;
  removeOnUnsave?: boolean;
};

function getCursorUrl(
  url: string,
  cursor: string,
  limit: number,
  seenCampaignIds: number[],
) {
  const [pathname, query = ""] = url.split("?");
  const params = new URLSearchParams(query);

  params.delete("page");
  params.set("per_page", String(limit));
  params.set("cursor", cursor);
  if (seenCampaignIds.length > 0) {
    params.set("seen_campaign_ids", seenCampaignIds.join(","));
  }

  return `${pathname}?${params.toString()}`;
}

type PendingNewPost = {
  postId: number;
  authorName: string;
  avatarUrl: string | null;
};

export default function PostListClient({
  initialData,
  initialUrl = "/newsfeed",
  limit = 10,
  emptyMessage = "No posts to display.",
  removeOnUnsave = false,
}: Props) {
  const [unsavedPostIds, setUnsavedPostIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [dataResponse, setDataResponse] = useState<any>(
    initialData ?? { data: [] },
  );

  const [isFetching, setIsFetching] = useState(false);
  const [pendingNewPosts, setPendingNewPosts] = useState<PendingNewPost[]>([]);
  const [isRefreshingNewPosts, setIsRefreshingNewPosts] = useState(false);
  const router = useRouter();

  const { data: userProfileData } = useGetUserProfileQuery("userProfile");
  const currentUserId = userProfileData?.user?.id;
  const isMainNewsfeed = initialUrl.startsWith("/newsfeed");

  useEffect(() => {
    setDataResponse(initialData ?? { data: [] });
  }, [initialData]);

  const [cursor, setCursor] = useState<string | null>(null);
  const [isScrolledDown, setIsScrolledDown] = useState(false);
  const { combinedData, hasMore, nextCursor, observerRef } =
    useCursorPagination({
      data: dataResponse,
      isFetching,
      cursor,
      setCursor,
      resetKey: initialUrl,
      observerOptions: {
        rootMargin: "1200px",
      },
    });

  const renderedPostIds = useMemo(
    () =>
      new Set(
        combinedData
          .filter((item: any) => !item?.is_sponsored && item?.id != null)
          .map((item: any) => Number(item.id)),
      ),
    [combinedData],
  );

  const renderedPostIdsRef = useRef<Set<number>>(renderedPostIds);
  useEffect(() => {
    renderedPostIdsRef.current = renderedPostIds;
  }, [renderedPostIds]);

  const visiblePendingPosts = useMemo(
    () => pendingNewPosts.filter((item) => !renderedPostIds.has(item.postId)),
    [pendingNewPosts, renderedPostIds],
  );

  useEffect(() => {
    if (!cursor) return;

    let cancelled = false;

    const fetchPage = async () => {
      setIsFetching(true);
      try {
        const seenCampaignIds = combinedData
          .filter((item: any) => item.is_sponsored && item.ad_campaign_id)
          .map((item: any) => item.ad_campaign_id);
        const res = await fetchWrapper(
          getCursorUrl(initialUrl, cursor, limit, seenCampaignIds),
        );
        if (!cancelled && res) setDataResponse(res);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };

    fetchPage();

    return () => {
      cancelled = true;
    };
  }, [initialUrl, cursor, limit]);

  const handleLoadNewPosts = useCallback(async () => {
    setIsRefreshingNewPosts(true);
    try {
      setPendingNewPosts([]);
      setCursor(null);
      const res = await fetchWrapper(initialUrl);
      if (res) {
        setDataResponse(res);
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      console.error("Failed to load new posts:", err);
    } finally {
      setIsRefreshingNewPosts(false);
    }
  }, [initialUrl]);

  // Track slight downward scroll so the "New posts" pill never floats at the top (scrollY <= 100),
  // and immediately appears as soon as the user scrolls down slightly.
  useEffect(() => {
    if (!isMainNewsfeed || typeof window === "undefined") return;

    const handleScroll = () => {
      setIsScrolledDown(window.scrollY > 100);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isMainNewsfeed]);

  // Queue real-time feed updates on the main Newsfeed cleanly (LinkedIn-style "New posts" pill)
  useEffect(() => {
    if (!isMainNewsfeed || !currentUserId) return;

    const handleIncomingPost = (payload: any) => {
      const postId = Number(payload?.post_id);
      const authorId = Number(payload?.author_id);
      if (!postId || authorId === Number(currentUserId)) return;
      if (renderedPostIdsRef.current.has(postId)) return;

      setPendingNewPosts((prev) => {
        if (prev.some((item) => item.postId === postId)) return prev;
        return [
          {
            postId,
            authorName: payload?.author_name || "Mind Unite Member",
            avatarUrl: payload?.author_profile_image_url || null,
          },
          ...prev,
        ];
      });
    };

    const unsubUser = subscribeUserChannel(currentUserId, {
      onNewsfeedPostCreated: handleIncomingPost,
    });
    const unsubNewsfeed = subscribeNewsfeedChannel(handleIncomingPost);

    return () => {
      unsubUser();
      unsubNewsfeed();
    };
  }, [isMainNewsfeed, currentUserId]);

  // Refresh feed immediately when a new post is published (including background media uploads)
  useEffect(() => {
    const handlePostCreated = async () => {
      try {
        setPendingNewPosts([]);
        setCursor(null);
        const res = await fetchWrapper(initialUrl);
        if (res) {
          setDataResponse(res);
        }
        if (!isMainNewsfeed) {
          router.refresh();
        }
      } catch (err) {
        console.error("Failed to refresh feed after post creation:", err);
      }
    };

    window.addEventListener("post-created", handlePostCreated);
    return () => {
      window.removeEventListener("post-created", handlePostCreated);
    };
  }, [initialUrl, isMainNewsfeed, router]);

  // On the Saved Posts page, drop a card as soon as the member unsaves it.
  useEffect(() => {
    if (!removeOnUnsave) return;

    const handleUnsaved = (event: Event) => {
      const postId = Number((event as CustomEvent).detail?.postId);
      if (!postId) return;
      setUnsavedPostIds((prev) => new Set(prev).add(postId));
    };

    window.addEventListener("post-unsaved", handleUnsaved);
    return () => {
      window.removeEventListener("post-unsaved", handleUnsaved);
    };
  }, [removeOnUnsave]);

  const visiblePosts = useMemo(
    () =>
      unsavedPostIds.size === 0
        ? combinedData
        : combinedData.filter(
            (item: any) =>
              item?.is_sponsored || !unsavedPostIds.has(Number(item?.id)),
          ),
    [combinedData, unsavedPostIds],
  );

  // Ensure only one video plays at a time across the entire feed
  useEffect(() => {
    const handleGlobalPlay = (e: Event) => {
      const currentVideo = e.target as HTMLVideoElement;
      if (!currentVideo || currentVideo.tagName !== "VIDEO") return;

      const allVideos = document.querySelectorAll("video");
      allVideos.forEach((video) => {
        if (video !== currentVideo && !video.paused) {
          video.pause();
        }
      });
    };

    document.addEventListener("play", handleGlobalPlay, true);
    return () => {
      document.removeEventListener("play", handleGlobalPlay, true);
    };
  }, []);

  const visibleAvatars = visiblePendingPosts
    .filter((item, idx, arr) =>
      arr.findIndex((other) => other.authorName === item.authorName) === idx,
    )
    .slice(0, 3);

  return (
    <section className="space-y-4 relative">
      {isMainNewsfeed && isScrolledDown && visiblePendingPosts.length > 0 && (
        <div className="sticky top-[88px] z-30 h-0 overflow-visible flex justify-center items-start pointer-events-none">
          <button
            type="button"
            onClick={handleLoadNewPosts}
            disabled={isRefreshingNewPosts}
            aria-label={
              visiblePendingPosts.length === 1
                ? "Load 1 new post"
                : `Load ${visiblePendingPosts.length} new posts`
            }
            className="pointer-events-auto animate-pop-in inline-flex items-center gap-2 rounded-full bg-primaryColor hover:bg-[#038d9f] active:scale-[0.98] text-white px-4 py-2 text-xs sm:text-sm font-semibold shadow-lg transition-all cursor-pointer disabled:opacity-80"
          >
            {visibleAvatars.length > 0 && (
              <span className="flex items-center -space-x-1.5 mr-0.5">
                {visibleAvatars.map((item) => (
                  <Image
                    key={item.postId}
                    src={item.avatarUrl || emptyImage}
                    alt={item.authorName}
                    width={20}
                    height={20}
                    className="w-5 h-5 rounded-full object-cover ring-1.5 ring-white bg-slate-100"
                  />
                ))}
              </span>
            )}
            {isRefreshingNewPosts ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {visiblePendingPosts.length === 1 ? "New post" : "New posts"}
            </span>
          </button>
        </div>
      )}

      {visiblePosts.map((post: any, index: number) => (
        <div key={post.id || `ad-${post.ad_campaign_id}`}>
          {post.is_sponsored === true ? (
            <PostAddedCard ad={post} priority={index === 0} />
          ) : (
            <PostCard post={post} priority={index === 0} />
          )}
        </div>
      ))}

      {isFetching && (
        <div className="space-y-4">
          <PostCardSkleton />
          <PostCardSkleton />
        </div>
      )}

      {hasMore && nextCursor && !isFetching && (
        <div ref={observerRef} className="h-2 w-full" />
      )}

      {!isFetching && visiblePosts.length === 0 && (
        <p className="text-center  text-primaryColor font-semibold w-full mt-6 py-10 border border-dashed border-borderColor rounded-md">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

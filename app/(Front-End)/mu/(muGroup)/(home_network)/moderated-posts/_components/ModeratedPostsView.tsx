"use client";

import {
  type ModeratedPost,
  useAppealModeratedPostMutation,
  useGetMyModeratedPostQuery,
  useGetMyModeratedPostsQuery,
} from "@/feature/slice/post/moderatedPostSlice";
import { formatContentForDisplay } from "@/lib/utils";
import { CommentIcon, LikeIcon } from "@/public/svgIcons/Icons";
import { Building2, EyeOff, Info, Lock, Scale, ShieldCheck, UsersRound } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

/**
 * Owner-only view of posts that Trust & Safety has hidden. The author can see
 * exactly which post was taken down and why; nobody else can see these posts.
 */
export default function ModeratedPostsView({ focusPostId }: { focusPostId: number | null }) {
  const [page, setPage] = useState(1);
  const focusRef = useRef<HTMLDivElement | null>(null);

  const focusQuery = useGetMyModeratedPostQuery(focusPostId ?? 0, { skip: focusPostId === null });
  const listQuery = useGetMyModeratedPostsQuery({ page, per_page: 10 });

  const focusPost = focusQuery.data?.data;
  const focusMissing = focusPostId !== null && focusQuery.isError;
  const otherPosts = (listQuery.data?.data ?? []).filter((post) => post.id !== focusPostId);
  const pagination = listQuery.data?.pagination;

  useEffect(() => {
    if (focusPost && focusRef.current) {
      focusRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [focusPost]);

  const isLoading = listQuery.isLoading || (focusPostId !== null && focusQuery.isLoading);

  return (
    <div className="space-y-5">
      <div className="border-b border-borderColor pb-4">
        <h1 className="text-xl font-semibold text-headerColor">Hidden posts</h1>
        <p className="mt-1 text-sm text-descriptionColor">
          These posts were hidden by the Mind Unite Team because they go against our Community
          Guidelines. Only you can see them here — they no longer appear on your profile, in the newsfeed, groups, or
          company pages.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-56 w-full animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : (
        <>
          {focusMissing && (
            <div className="flex gap-3 rounded-xl border border-borderColor bg-slate-50 p-4 text-sm text-descriptionColor">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primaryColor" />
              This post is no longer hidden — it may have been restored or removed. Your other hidden
              posts are listed below.
            </div>
          )}

          {focusPost && (
            <div ref={focusRef} className="scroll-mt-28">
              <ModeratedPostCard post={focusPost} highlighted />
            </div>
          )}

          {otherPosts.length > 0 && (
            <div className="space-y-4">
              {focusPost && (
                <h2 className="pt-2 text-sm font-semibold text-headerColor">Your other hidden posts</h2>
              )}
              {otherPosts.map((post) => (
                <ModeratedPostCard key={post.id} post={post} />
              ))}
            </div>
          )}

          {!focusPost && otherPosts.length === 0 && (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-borderColor py-14 text-center">
              <ShieldCheck className="h-10 w-10 text-primaryColor" />
              <p className="mt-3 font-medium text-headerColor">You have no hidden posts</p>
              <p className="mt-1 text-sm text-descriptionColor">
                All your posts are visible according to their audience settings.
              </p>
            </div>
          )}

          {pagination && pagination.last_page > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-borderColor px-3 py-1.5 text-headerColor disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-descriptionColor">
                Page {pagination.current_page} of {pagination.last_page}
              </span>
              <button
                type="button"
                disabled={page >= pagination.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-borderColor px-3 py-1.5 text-headerColor disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ModeratedPostCard({ post, highlighted = false }: { post: ModeratedPost; highlighted?: boolean }) {
  const ContextIcon = post.type === "company" ? Building2 : UsersRound;

  return (
    <article
      className={`overflow-hidden rounded-xl border bg-white ${
        highlighted ? "border-rose-300 ring-2 ring-rose-100" : "border-borderColor"
      }`}
    >
      <div className="flex gap-3 border-b border-rose-100 bg-rose-50 px-4 py-3">
        <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-rose-700">
            Hidden by Mind Unite Team
            {post.hidden_at_formatted && (
              <span className="font-normal text-rose-600/80"> · {post.hidden_at_formatted}</span>
            )}
          </p>
          {post.hidden_reason && (
            <p className="mt-0.5 text-rose-700">
              <span className="font-medium">Reason:</span> {post.hidden_reason}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-descriptionColor">
          {post.created_at_formatted && <span>Posted {post.created_at_formatted}</span>}
          {post.context_name && (
            <span className="inline-flex items-center gap-1">
              <ContextIcon className="h-3.5 w-3.5" />
              {post.type === "company" ? "on" : "in"} {post.context_name}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <LikeIcon className="h-3.5 w-3.5" />
            {post.total_like} {post.total_like === 1 ? "like" : "likes"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CommentIcon className="h-3.5 w-3.5" />
            {post.total_comment} {post.total_comment === 1 ? "comment" : "comments"}
          </span>
        </div>

        {post.description ? (
          <div
            className="wrap-break-word text-[15px] leading-7 text-headerColor/85 [&_p]:min-h-6"
            dangerouslySetInnerHTML={{ __html: formatContentForDisplay(post.description) }}
          />
        ) : (
          post.media.length === 0 && <p className="text-sm italic text-descriptionColor">No caption</p>
        )}

        {post.media.length > 0 && (
          <div className={`grid gap-2 ${post.media.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
            {post.media.map((media) => (
              <div
                key={media.id}
                className={`relative overflow-hidden rounded-lg bg-slate-100 ${
                  post.media.length === 1 ? "max-h-[480px]" : "aspect-square"
                }`}
              >
                {media.type === "video" ? (
                  <video src={media.url} controls className="h-full max-h-[480px] w-full object-contain" />
                ) : post.media.length === 1 ? (
                  <Image
                    src={media.url}
                    alt="Hidden post media"
                    width={800}
                    height={480}
                    unoptimized
                    className="mx-auto max-h-[480px] w-auto object-contain"
                  />
                ) : (
                  <Image src={media.url} alt="Hidden post media" fill unoptimized className="object-cover" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <AppealSection post={post} />
    </article>
  );
}

/**
 * One appeal per takedown: the author explains why the decision is wrong and
 * a moderator re-reviews it. Shows the appeal's status once filed.
 */
function AppealSection({ post }: { post: ModeratedPost }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [appeal, { isLoading }] = useAppealModeratedPostMutation();
  const tooShort = message.trim().length < 10;

  const submit = async () => {
    try {
      const res = await appeal({ id: post.id, message: message.trim() }).unwrap();
      toast.success(res.message);
      setOpen(false);
      setMessage("");
    } catch (error) {
      const msg = (error as { data?: { message?: string } })?.data?.message;
      toast.error(msg || "Could not send your appeal. Please try again.");
    }
  };

  const filed = post.appeal;

  return (
    <div className="border-t border-borderColor/70 bg-slate-50 px-4 py-3 text-sm">
      {filed ? (
        <div className="space-y-1.5">
          <p className="flex flex-wrap items-center gap-2 font-medium text-headerColor">
            <Scale className="h-4 w-4 text-primaryColor" />
            {filed.status === "pending" && "Appeal under review"}
            {filed.status === "rejected" && "Appeal reviewed — the decision stays"}
            {filed.status === "approved" && "Appeal approved"}
            <span className="text-xs font-normal text-descriptionColor">
              {filed.status === "pending" ? `Sent ${filed.submitted_at_formatted ?? ""}` : filed.decided_at_formatted}
            </span>
          </p>
          <p className="text-xs text-descriptionColor">
            <span className="font-medium">Your appeal:</span> {filed.message}
          </p>
          {filed.response && (
            <p className="text-xs text-descriptionColor">
              <span className="font-medium">Moderator response:</span> {filed.response}
            </p>
          )}
          {filed.status === "pending" && (
            <p className="text-xs text-descriptionColor">We&apos;ll notify you as soon as a moderator has reviewed it.</p>
          )}
        </div>
      ) : open ? (
        <div className="space-y-2">
          <label htmlFor={`appeal-${post.id}`} className="block font-medium text-headerColor">
            Why should this decision be reviewed?
          </label>
          <textarea
            id={`appeal-${post.id}`}
            rows={3}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Explain why your post follows the Community Guidelines…"
            className="w-full rounded-lg border border-borderColor bg-white p-2.5 text-sm outline-none focus:border-primaryColor focus:ring-2 focus:ring-primaryColor/15"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-descriptionColor">
              {tooShort ? "At least 10 characters." : `${message.trim().length}/1000`} · You can appeal each decision once.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-borderColor bg-white px-3 py-1.5 text-xs font-medium text-headerColor hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoading || tooShort}
                onClick={() => void submit()}
                className="rounded-lg bg-primaryColor px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? "Sending…" : "Send appeal"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-descriptionColor">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            Only you can see this post
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 font-semibold text-primaryColor hover:underline cursor-pointer"
          >
            <Scale className="h-3.5 w-3.5" />
            Think this is a mistake? Request a review
          </button>
        </div>
      )}
    </div>
  );
}

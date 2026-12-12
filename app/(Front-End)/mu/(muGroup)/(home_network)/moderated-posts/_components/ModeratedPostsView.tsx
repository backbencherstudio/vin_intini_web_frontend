"use client";

import {
  type ModeratedPost,
  useAppealModeratedPostMutation,
  useGetMyModeratedPostQuery,
  useGetMyModeratedPostsQuery,
} from "@/feature/slice/post/moderatedPostSlice";
import { formatContentForDisplay } from "@/lib/utils";
import { CommentIcon, LikeIcon } from "@/public/svgIcons/Icons";
import { Building2, ChevronDown, EyeOff, Info, Lock, Scale, ShieldCheck, UsersRound } from "lucide-react";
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
  // Only a 404 means the post is no longer hidden; anything else is a failed request.
  const focusStatus = (focusQuery.error as { status?: number | string } | undefined)?.status;
  const focusMissing = focusPostId !== null && focusQuery.isError && focusStatus === 404;
  const focusFailed = focusPostId !== null && focusQuery.isError && focusStatus !== 404;
  const listFailed = listQuery.isError && !listQuery.data;
  const otherPosts = (listQuery.data?.data ?? []).filter((post) => post.id !== focusPostId);
  const pagination = listQuery.data?.pagination;

  useEffect(() => {
    if (focusPost && focusRef.current) {
      focusRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [focusPost]);

  const isLoading = listQuery.isLoading || (focusPostId !== null && focusQuery.isLoading);

  return (
    <div className="min-w-0 space-y-5">
      <div className="border-b border-borderColor pb-4">
        <h1 className="text-lg font-semibold sm:text-xl text-headerColor">Hidden posts</h1>
        <p className="mt-1 text-sm leading-6 text-descriptionColor">
          Posts hidden by the Mind Unite Team because they go against our Community Guidelines. Only you can see them — they
          no longer appear on your profile, in the newsfeed, groups or company pages. If you think a decision is
          wrong, you can ask for a review once.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : listFailed || focusFailed ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-borderColor py-14 text-center">
          <Info className="h-10 w-10 text-primaryColor" />
          <p className="mt-3 font-medium text-headerColor">We couldn&apos;t load your hidden posts</p>
          <p className="mt-1 text-sm text-descriptionColor">Please check your connection and try again.</p>
          <button
            type="button"
            onClick={() => {
              void listQuery.refetch();
              if (focusPostId !== null) void focusQuery.refetch();
            }}
            className="mt-4 rounded-lg border border-borderColor px-4 py-1.5 text-sm font-medium text-headerColor hover:bg-slate-50 cursor-pointer"
          >
            Try again
          </button>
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
            <div className="space-y-2.5">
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
  // Collapsed by default so many hidden posts stay a short list; the one opened from a notification starts open.
  const [open, setOpen] = useState(highlighted);
  const [expanded, setExpanded] = useState(false);
  const html = post.description ? formatContentForDisplay(post.description) : "";
  const isLong = (post.description?.length ?? 0) > 320;
  const excerpt = plainExcerpt(post.description);
  const thumbnail = post.media.find((media) => media.type !== "video");
  const bodyId = `hidden-post-${post.id}`;

  return (
    <article
      className={`overflow-hidden rounded-xl border bg-white ${
        highlighted ? "border-primaryColor/60 ring-2 ring-primaryColor/15" : "border-borderColor"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 px-3 py-3 text-left transition hover:bg-slate-50 sm:px-4 cursor-pointer"
      >
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-descriptionColor sm:h-14 sm:w-14">
          {thumbnail ? (
            <Image src={thumbnail.url} alt="" fill unoptimized sizes="56px" className="object-cover" />
          ) : (
            <EyeOff className="h-5 w-5" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 text-sm font-medium text-headerColor">
            {excerpt || (post.media.length > 0 ? "Photo or video post" : "Post without text")}
          </span>
          {post.hidden_reason && (
            <span className="mt-0.5 line-clamp-1 text-xs text-descriptionColor">
              <span className="font-medium">Reason:</span> {post.hidden_reason}
            </span>
          )}
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-descriptionColor">
            {post.hidden_at_formatted && <span>Hidden {post.hidden_at_formatted}</span>}
            <AppealStatusChip appeal={post.appeal} />
          </span>
        </span>

        <ChevronDown
          className={`h-5 w-5 shrink-0 text-descriptionColor transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div id={bodyId} className="border-t border-borderColor/70">
          <div className="space-y-4 px-4 py-4 sm:px-5">
            {/* Why */}
            <section className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-3 sm:p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Why it was hidden</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-headerColor">
                {post.hidden_reason || "It goes against our Community Guidelines."}
              </p>
              {post.hidden_at_formatted && (
                <p className="mt-1.5 text-xs text-descriptionColor">Hidden by the Mind Unite Team · {post.hidden_at_formatted}</p>
              )}
            </section>

            {/* The post itself */}
            <section aria-label="Hidden post">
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
                  {post.total_like}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CommentIcon className="h-3.5 w-3.5" />
                  {post.total_comment}
                </span>
              </div>

              {html ? (
                <>
                  <div
                    className={`mt-2 break-words text-sm leading-6 text-headerColor/85 sm:text-[15px] sm:leading-7 [&_p]:min-h-6 ${
                      isLong && !expanded ? "line-clamp-5" : ""
                    }`}
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                  {isLong && (
                    <button
                      type="button"
                      onClick={() => setExpanded((value) => !value)}
                      className="mt-1 text-xs font-semibold text-primaryColor hover:underline cursor-pointer"
                    >
                      {expanded ? "Show less" : "Show more"}
                    </button>
                  )}
                </>
              ) : (
                post.media.length === 0 && <p className="mt-2 text-sm italic text-descriptionColor">No caption</p>
              )}

              {post.media.length > 0 && (
                <div
                  className={`mt-3 grid gap-2 ${
                    post.media.length === 1 ? "grid-cols-1" : post.media.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
                  }`}
                >
                  {post.media.map((media) => (
                    <div
                      key={media.id}
                      className={`relative overflow-hidden rounded-lg bg-slate-100 ${
                        post.media.length === 1 ? "aspect-video max-h-80" : "aspect-square"
                      }`}
                    >
                      {media.type === "video" ? (
                        <video src={media.url} controls className="h-full w-full object-contain" />
                      ) : (
                        <Image
                          src={media.url}
                          alt="Hidden post media"
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 100vw, 600px"
                          className={post.media.length === 1 ? "object-contain" : "object-cover"}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <AppealSection post={post} />
        </div>
      )}
    </article>
  );
}

/** First words of the post as plain text, for the collapsed row (rendered as text, never as HTML). */
function plainExcerpt(description?: string | null): string {
  if (!description) return "";
  return description
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function AppealStatusChip({ appeal }: { appeal: ModeratedPost["appeal"] }) {
  if (!appeal) return null;

  const config = {
    pending: { label: "Appeal under review", dot: "bg-amber-500" },
    rejected: { label: "Appeal not accepted", dot: "bg-gray-400" },
    approved: { label: "Appeal accepted", dot: "bg-emerald-500" },
  }[appeal.status as "pending" | "rejected" | "approved"];

  if (!config) return null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-headerColor">
      <span className={`h-2 w-2 rounded-full ${config.dot}`} aria-hidden />
      {config.label}
    </span>
  );
}

/**
 * One appeal per takedown: the author explains why the decision is wrong and
 * a moderator re-reviews it. Once filed, shows the appeal and the team's answer.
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

  if (filed) {
    return (
      <div className="space-y-3 border-t border-borderColor/70 bg-slate-50/70 px-4 py-4 text-sm sm:px-5">
        <div>
          <p className="flex flex-wrap items-baseline gap-x-2 text-xs font-semibold uppercase tracking-wide text-descriptionColor">
            Your appeal
            {filed.submitted_at_formatted && <span className="font-normal normal-case tracking-normal">{filed.submitted_at_formatted}</span>}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words leading-6 text-headerColor">{filed.message}</p>
        </div>

        {filed.status === "pending" ? (
          <p className="flex gap-2 rounded-lg border border-borderColor bg-white p-3 text-descriptionColor">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-primaryColor" />
            A moderator is reviewing your appeal. We&apos;ll notify you when there is a decision.
          </p>
        ) : (
          <div
            className={`rounded-lg border bg-white p-3 ${
              filed.status === "approved" ? "border-emerald-200" : "border-borderColor"
            }`}
          >
            <p className="font-semibold text-headerColor">
              {filed.status === "approved"
                ? "Your appeal was accepted — the post is visible again."
                : "Your appeal was reviewed. The post stays hidden."}
            </p>
            {filed.response && (
              <div className="mt-2 border-l-2 border-primaryColor/50 pl-3">
                <p className="text-xs font-semibold text-descriptionColor">Response from the Mind Unite Team</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words leading-6 text-headerColor">{filed.response}</p>
              </div>
            )}
            {filed.decided_at_formatted && <p className="mt-2 text-xs text-descriptionColor">Decided {filed.decided_at_formatted}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="border-t border-borderColor/70 bg-slate-50/70 px-4 py-4 text-sm sm:px-5">
      {open ? (
        <div className="space-y-2">
          <label htmlFor={`appeal-${post.id}`} className="block font-medium text-headerColor">
            Why should this decision be reviewed?
          </label>
          <textarea
            id={`appeal-${post.id}`}
            rows={4}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Explain why your post follows the Community Guidelines…"
            className="w-full rounded-lg border border-borderColor bg-white p-2.5 text-sm outline-none focus:border-primaryColor focus:ring-2 focus:ring-primaryColor/15"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-descriptionColor">
              {tooShort ? "At least 10 characters." : `${message.trim().length}/1000`} · You can appeal each decision once.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg border border-borderColor bg-white px-3 py-2 text-xs font-medium text-headerColor hover:bg-slate-100 sm:flex-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoading || tooShort}
                onClick={() => void submit()}
                className="flex-1 rounded-lg bg-primaryColor px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:flex-none cursor-pointer"
              >
                {isLoading ? "Sending…" : "Send appeal"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-1.5 text-xs text-descriptionColor">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Think this was a mistake? You can ask the team to review it once.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-primaryColor/40 bg-white px-3.5 py-2 text-xs font-semibold text-primaryColor transition hover:bg-primaryColor/5 sm:w-auto cursor-pointer"
          >
            <Scale className="h-3.5 w-3.5" />
            Request a review
          </button>
        </div>
      )}
    </div>
  );
}

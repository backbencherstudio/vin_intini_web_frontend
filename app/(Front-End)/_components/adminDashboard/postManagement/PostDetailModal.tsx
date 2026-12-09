"use client";

import AdminPagination from "@/components/reusable/dashboard/AdminPagination";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  type AdminPostCommentPermission,
  type AdminPostDetail,
  type AdminPostVisibility,
  useDeleteAdminPostCommentMutation,
  useDeleteAdminPostReplyMutation,
  useGetAdminPostCommentsQuery,
  useGetAdminPostDetailsQuery,
  useUpdateAdminPostMutation,
} from "@/feature/slice/admin/posts/adminPostApi";
import { formatContentForDisplay } from "@/lib/utils";
import {
  Building2,
  ExternalLink,
  EyeOff,
  Flag,
  Heart,
  MessageCircle,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  Avatar,
  COMMENT_PERMISSION_LABELS,
  getErrorMessage,
  PostStatusBadge,
  PostTypeBadge,
  VISIBILITY_LABELS,
  VisibilityChip,
} from "./PostModerationShared";

type Tab = "details" | "comments" | "reports" | "edit";

const REPORT_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  reviewed: "bg-blue-50 text-blue-700 border-blue-200",
  resolved: "bg-teal-50 text-[#038A9D] border-teal-200",
  dismissed: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function PostDetailModal({
  postId,
  onClose,
  onHide,
  onRestore,
  onDelete,
  isRestoring,
}: {
  postId: number | null;
  onClose: () => void;
  onHide: (post: AdminPostDetail) => void;
  onRestore: (post: AdminPostDetail) => void;
  onDelete: (post: AdminPostDetail) => void;
  isRestoring: boolean;
}) {
  const [tab, setTab] = useState<Tab>("details");
  const { data, isLoading, isFetching, isError } = useGetAdminPostDetailsQuery(
    postId ?? 0,
    { skip: postId === null },
  );
  const post = postId !== null ? data?.data : undefined;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "details", label: "Details" },
    { id: "comments", label: "Comments", count: post?.total_comment },
    { id: "reports", label: "Reports", count: post?.reports_count },
    { id: "edit", label: "Edit" },
  ];

  return (
    <CustomModal
      open={postId !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={post ? `Post #${post.id} · ${post.type_label}` : "Post details"}
      size="lg"
    >
      {isLoading || (isFetching && !post) ? (
        <div className="space-y-3 py-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 w-full animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      ) : isError || !post ? (
        <p className="py-10 text-center text-sm text-red-500">
          This post could not be loaded. It may have been deleted.
        </p>
      ) : (
        <div className="space-y-4 pt-1">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                src={post.industry?.logo_url ?? post.author?.profile_image_url}
                alt={post.industry?.name ?? post.author?.name ?? "Author"}
                size={44}
                rounded={post.industry ? "lg" : "full"}
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-gray-900">
                  {post.industry?.name ?? post.author?.name ?? "Deleted user"}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {post.industry
                    ? `Posted by ${post.author?.name ?? "unknown"}`
                    : post.author?.email ?? post.author?.username ?? ""}
                  {post.created_at_formatted ? ` · ${post.created_at_formatted}` : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <PostTypeBadge type={post.type} />
                  <PostStatusBadge status={post.status} />
                  {post.author?.is_suspended && (
                    <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                      Author suspended
                    </span>
                  )}
                  {post.author?.is_deleted && (
                    <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                      Author deleted
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {post.public_url && (
                <Link
                  href={post.public_url}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View on site
                </Link>
              )}
              {post.status === "hidden" ? (
                <button
                  type="button"
                  disabled={isRestoring}
                  onClick={() => onRestore(post)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isRestoring ? "Restoring…" : "Restore"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onHide(post)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(post)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          {post.status === "hidden" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <p className="font-semibold">Hidden from the platform</p>
              <p className="mt-0.5">
                {post.hidden_reason || "No reason recorded."}
              </p>
              <p className="mt-1 text-xs text-red-700/80">
                {post.hidden_by ? `By ${post.hidden_by.name}` : ""}
                {post.hidden_at_formatted ? ` · ${post.hidden_at_formatted}` : ""}
              </p>
            </div>
          )}

          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-gray-200">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition cursor-pointer ${
                  tab === item.id
                    ? "border-[#04A1B7] text-[#04A1B7]"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                {item.label}
                {item.count !== undefined && (
                  <span className="rounded-full bg-gray-100 px-1.5 text-[10px] font-bold text-gray-600">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === "details" && <DetailsTab post={post} />}
          {tab === "comments" && <CommentsTab postId={post.id} />}
          {tab === "reports" && <ReportsTab post={post} />}
          {tab === "edit" && (
            <EditTab post={post} onSaved={() => setTab("details")} />
          )}
        </div>
      )}
    </CustomModal>
  );
}

function DetailsTab({ post }: { post: AdminPostDetail }) {
  return (
    <div className="space-y-4">
      {post.description ? (
        <div
          className="wrap-break-word text-sm leading-relaxed text-gray-800 [&_p]:min-h-5"
          dangerouslySetInnerHTML={{ __html: formatContentForDisplay(post.description) }}
        />
      ) : (
        <p className="text-sm italic text-gray-400">No caption</p>
      )}

      {post.media.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {post.media.map((media) => (
            <a
              key={media.id}
              href={media.url}
              target="_blank"
              rel="noreferrer"
              className="relative block aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
            >
              {media.type === "video" ? (
                <video src={media.url} controls className="h-full w-full object-cover" />
              ) : (
                <Image
                  src={media.url}
                  alt={`Post media ${media.id}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              )}
            </a>
          ))}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-gray-200 bg-gray-50/60 p-4 text-sm md:grid-cols-4">
        <div>
          <dt className="text-xs text-gray-500">Audience</dt>
          <dd className="mt-0.5">
            <VisibilityChip visibility={post.visibility} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Who can comment</dt>
          <dd className="mt-0.5 text-gray-800">
            {COMMENT_PERMISSION_LABELS[post.who_can_comment] ?? post.who_can_comment}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Engagement</dt>
          <dd className="mt-0.5 flex items-center gap-3 text-gray-800">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              {post.total_like}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5 text-[#04A1B7]" />
              {post.total_comment}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Reports</dt>
          <dd className="mt-0.5 inline-flex items-center gap-1 text-gray-800">
            <Flag className="h-3.5 w-3.5 text-amber-500" />
            {post.open_reports_count} open / {post.reports_count} total
          </dd>
        </div>
        {post.group && (
          <div className="col-span-2">
            <dt className="text-xs text-gray-500">Group</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 text-gray-800">
              <UsersRound className="h-3.5 w-3.5 text-violet-500" />
              {post.group.name}
            </dd>
          </div>
        )}
        {post.industry && (
          <div className="col-span-2">
            <dt className="text-xs text-gray-500">Company page</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 text-gray-800">
              <Building2 className="h-3.5 w-3.5 text-sky-500" />
              {post.industry.name}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function CommentsTab({ postId }: { postId: number }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const { data, isLoading, isFetching, isError } = useGetAdminPostCommentsQuery({
    id: postId,
    page,
    per_page: pageSize,
  });
  const [deleteComment] = useDeleteAdminPostCommentMutation();
  const [deleteReply] = useDeleteAdminPostReplyMutation();

  const handleDelete = async (kind: "comment" | "reply", id: number) => {
    const key = `${kind}-${id}`;
    setPendingDelete(key);
    try {
      const res =
        kind === "comment"
          ? await deleteComment({ commentId: id }).unwrap()
          : await deleteReply({ replyId: id }).unwrap();
      toast.success(res.message);
    } catch (error) {
      toast.error(getErrorMessage(error, `Failed to delete ${kind}.`));
    } finally {
      setPendingDelete(null);
    }
  };

  if (isLoading) {
    return <div className="h-24 w-full animate-pulse rounded-lg bg-gray-100" />;
  }

  if (isError) {
    return <p className="py-6 text-center text-sm text-red-500">Failed to load comments.</p>;
  }

  const comments = data?.data ?? [];
  const pagination = data?.pagination;

  if (comments.length === 0) {
    return <p className="py-8 text-center text-sm text-gray-500">No comments on this post.</p>;
  }

  return (
    <div className={`space-y-3 ${isFetching ? "opacity-60" : ""}`}>
      {comments.map((comment) => (
        <div key={comment.id} className="rounded-lg border border-gray-200 p-3">
          <CommentRow
            item={comment}
            deleting={pendingDelete === `comment-${comment.id}`}
            onDelete={() => handleDelete("comment", comment.id)}
            deleteHint={comment.replies.length > 0 ? `and ${comment.replies.length} repl${comment.replies.length === 1 ? "y" : "ies"}` : undefined}
          />
          {comment.replies.length > 0 && (
            <div className="mt-3 space-y-3 border-l-2 border-gray-100 pl-4">
              {comment.replies.map((reply) => (
                <CommentRow
                  key={reply.id}
                  item={reply}
                  deleting={pendingDelete === `reply-${reply.id}`}
                  onDelete={() => handleDelete("reply", reply.id)}
                />
              ))}
            </div>
          )}
        </div>
      ))}

      {pagination && pagination.last_page > 1 && (
        <AdminPagination
          pagination={{
            current_page: pagination.current_page,
            total: pagination.total,
            total_page: pagination.last_page,
            limit: pagination.per_page,
          }}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

function CommentRow({
  item,
  deleting,
  onDelete,
  deleteHint,
}: {
  item: {
    body: string | null;
    image_url: string | null;
    like_count: number;
    author: { name: string; profile_image_url: string | null; is_company: boolean };
    created_at_human: string | null;
  };
  deleting: boolean;
  onDelete: () => void;
  deleteHint?: string;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex gap-3">
      <Avatar
        src={item.author.profile_image_url}
        alt={item.author.name}
        size={30}
        rounded={item.author.is_company ? "lg" : "full"}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-semibold text-gray-900">{item.author.name}</span>
          {item.author.is_company && (
            <span className="rounded bg-sky-50 px-1.5 text-[10px] font-semibold text-sky-700">
              Company
            </span>
          )}
          <span className="text-gray-400">{item.created_at_human}</span>
          <span className="inline-flex items-center gap-0.5 text-gray-400">
            <Heart className="h-3 w-3" /> {item.like_count}
          </span>
        </div>
        {item.body && (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-800">{item.body}</p>
        )}
        {item.image_url && (
          <a href={item.image_url} target="_blank" rel="noreferrer" className="mt-2 block w-32">
            <Image
              src={item.image_url}
              alt="Comment attachment"
              width={128}
              height={96}
              unoptimized
              className="h-24 w-32 rounded-md border border-gray-200 object-cover"
            />
          </a>
        )}
      </div>
      <div className="shrink-0">
        {confirming ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={deleting}
              onClick={onDelete}
              title={deleteHint ? `Also deletes ${deleteHint}` : undefined}
              className="rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? "Deleting…" : "Confirm"}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirming(false)}
              className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label="Delete"
            className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function ReportsTab({ post }: { post: AdminPostDetail }) {
  if (post.reports.length === 0) {
    return <p className="py-8 text-center text-sm text-gray-500">No one has reported this post.</p>;
  }

  return (
    <div className="space-y-3">
      {post.reports.map((report) => (
        <div key={report.id} className="rounded-lg border border-gray-200 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Avatar
                src={report.reporter?.profile_image_url}
                alt={report.reporter?.name ?? "Reporter"}
                size={28}
              />
              <div>
                <p className="font-semibold text-gray-900">{report.reporter?.name ?? "Deleted user"}</p>
                <p className="text-xs text-gray-500">{report.created_at_formatted}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-700">
                {report.reason_label}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${REPORT_STATUS_STYLES[report.status] ?? ""}`}
              >
                {report.status}
              </span>
            </div>
          </div>
          {report.details && <p className="mt-2 text-gray-700">{report.details}</p>}
          {report.admin_note && (
            <p className="mt-2 rounded-md bg-gray-50 px-2 py-1.5 text-xs text-gray-600">
              <span className="font-semibold">Moderator note:</span> {report.admin_note}
              {report.reviewer ? ` — ${report.reviewer.name}` : ""}
            </p>
          )}
        </div>
      ))}
      <Link
        href="/dashboard/user-management/user-reports"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#04A1B7] hover:underline"
      >
        Open Trust & Safety queue
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}

function EditTab({ post, onSaved }: { post: AdminPostDetail; onSaved: () => void }) {
  const [description, setDescription] = useState(post.description ?? "");
  const [visibility, setVisibility] = useState<AdminPostVisibility>(post.visibility);
  const [whoCanComment, setWhoCanComment] = useState<AdminPostCommentPermission>(post.who_can_comment);
  const [updatePost, { isLoading }] = useUpdateAdminPostMutation();

  const dirty =
    description !== (post.description ?? "") ||
    visibility !== post.visibility ||
    whoCanComment !== post.who_can_comment;

  const handleSave = async () => {
    const body: Parameters<typeof updatePost>[0] = { id: post.id };
    if (description !== (post.description ?? "")) body.description = description;
    if (visibility !== post.visibility) body.visibility = visibility;
    if (whoCanComment !== post.who_can_comment) body.who_can_comment = whoCanComment;

    try {
      const res = await updatePost(body).unwrap();
      toast.success(res.message || "Post updated.");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update post."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
        <Pencil className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Edits are applied immediately and recorded in the security audit log. Use them to remove
        personal data or narrow the audience; to take content down, hide the post instead.
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-description" className="text-xs font-semibold text-gray-700">
          Caption
        </label>
        <textarea
          id="edit-description"
          rows={6}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
        />
        <p className="text-right text-[11px] text-gray-400">{description.length}/5000</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="edit-visibility" className="text-xs font-semibold text-gray-700">
            Audience
          </label>
          <select
            id="edit-visibility"
            value={visibility}
            disabled={post.allowed_visibilities.length < 2}
            onChange={(e) => setVisibility(e.target.value as AdminPostVisibility)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#04A1B7] disabled:bg-gray-50 disabled:text-gray-500"
          >
            {post.allowed_visibilities.map((option) => (
              <option key={option} value={option}>
                {VISIBILITY_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="edit-comments" className="text-xs font-semibold text-gray-700">
            Who can comment
          </label>
          <select
            id="edit-comments"
            value={whoCanComment}
            onChange={(e) => setWhoCanComment(e.target.value as AdminPostCommentPermission)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#04A1B7]"
          >
            {(Object.keys(COMMENT_PERMISSION_LABELS) as AdminPostCommentPermission[]).map((option) => (
              <option key={option} value={option}>
                {COMMENT_PERMISSION_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!dirty || isLoading}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-lg bg-[#04A1B7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#038A9D] disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {isLoading ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

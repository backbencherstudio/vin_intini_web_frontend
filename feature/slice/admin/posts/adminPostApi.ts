import baseApiSlice from "../../baseApi";
import type { AdminPagination } from "../reports/adminReportApi";

export type AdminPostType = "user" | "group" | "company";
export type AdminPostStatus = "active" | "hidden";
export type AdminPostVisibility =
  | "public"
  | "connections"
  | "groups"
  | "followers"
  | "private";
export type AdminPostCommentPermission = "anyone" | "connections" | "no_one";
export type AdminPostBulkAction = "hide" | "restore" | "delete";

export interface AdminPostMedia {
  id: number;
  type: "image" | "video";
  url: string;
}

export interface AdminPostAuthor {
  id: number;
  name: string;
  username: string | null;
  email: string | null;
  profile_image_url: string | null;
  is_suspended: boolean;
  is_deleted: boolean;
}

export interface AdminPost {
  sl_no?: number;
  id: number;
  type: AdminPostType;
  type_label: string;
  description: string | null;
  excerpt: string;
  visibility: AdminPostVisibility;
  who_can_comment: AdminPostCommentPermission;
  allowed_visibilities: AdminPostVisibility[];
  status: AdminPostStatus;
  hidden_at: string | null;
  hidden_at_formatted: string | null;
  hidden_reason: string | null;
  hidden_by: { id: number; name: string } | null;
  total_like: number;
  total_comment: number;
  media_count: number;
  media: AdminPostMedia[];
  reports_count: number;
  open_reports_count: number;
  author: AdminPostAuthor | null;
  industry: {
    id: number;
    name: string;
    slug: string | null;
    logo_url: string | null;
  } | null;
  group: { id: number; name: string; logo_url: string | null } | null;
  public_url: string | null;
  created_at: string | null;
  created_at_formatted: string | null;
  created_at_human: string | null;
  updated_at: string | null;
}

export interface AdminPostReport {
  id: number;
  reason: string;
  reason_label: string;
  details: string | null;
  status: "pending" | "reviewed" | "resolved" | "dismissed";
  moderation_action: string | null;
  admin_note: string | null;
  reporter: {
    id: number;
    name: string;
    username: string | null;
    profile_image_url: string | null;
  } | null;
  reviewer: { id: number; name: string } | null;
  created_at_formatted: string | null;
  created_at_human: string | null;
}

export interface AdminPostDetail extends AdminPost {
  reports: AdminPostReport[];
}

export interface AdminPostSummary {
  total_posts: number;
  active_posts: number;
  hidden_posts: number;
  user_posts: number;
  group_posts: number;
  company_posts: number;
  reported_posts: number;
  today_posts: number;
}

export interface AdminPostsResponse {
  success: boolean;
  message?: string;
  data: AdminPost[];
  summary: AdminPostSummary;
  pagination: AdminPagination;
}

export interface GetAdminPostsParams {
  search?: string;
  type?: AdminPostType;
  status?: AdminPostStatus;
  visibility?: AdminPostVisibility;
  media?: "with_media" | "image" | "video" | "text_only";
  reported?: "open" | "any" | "none";
  author_id?: number;
  industry_id?: number;
  group_id?: number;
  date_from?: string;
  date_to?: string;
  sort?: "latest" | "oldest" | "most_liked" | "most_commented" | "most_reported";
  page?: number;
  per_page?: number;
}

export interface AdminPostCommentAuthor {
  id: number | null;
  name: string;
  username: string | null;
  profile_image_url: string | null;
  /** The person who wrote it, even when posting as a company page. */
  user_id: number | null;
  is_company: boolean;
}

export interface AdminPostReply {
  id: number;
  kind: "reply";
  body: string | null;
  image_url: string | null;
  like_count: number;
  author: AdminPostCommentAuthor;
  reply_to_user: {
    id: number;
    name: string;
    username: string | null;
  } | null;
  created_at_formatted: string | null;
  created_at_human: string | null;
}

export interface AdminPostComment extends Omit<AdminPostReply, "kind"> {
  kind: "comment";
  reply_count: number;
  replies: AdminPostReply[];
}

export interface AdminPostCommentsResponse {
  success: boolean;
  summary: { total_comments: number; total_replies: number };
  data: AdminPostComment[];
  pagination: AdminPagination;
}

type MessageResponse = { success: boolean; message: string };
type PostDetailResponse = MessageResponse & { data: AdminPostDetail };

// "User" refreshes the admin User details panel (hidden-post counts, activity badges).
const MODERATION_TAGS = ["adminPosts", "userReports", "Post", "User"] as const;

const adminPostApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminPosts: builder.query<AdminPostsResponse, GetAdminPostsParams | void>({
      query: (params) => ({
        url: "/admin/posts",
        params: params ? { ...params } : undefined,
      }),
      providesTags: ["adminPosts"],
    }),

    getAdminPostDetails: builder.query<
      { success: boolean; data: AdminPostDetail },
      number
    >({
      query: (id) => `/admin/posts/${id}`,
      providesTags: (_result, _error, id) => [{ type: "adminPosts", id }],
    }),

    getAdminPostComments: builder.query<
      AdminPostCommentsResponse,
      { id: number; page?: number; per_page?: number }
    >({
      query: ({ id, ...params }) => ({
        url: `/admin/posts/${id}/comments`,
        params,
      }),
      providesTags: ["adminPosts"],
    }),

    updateAdminPost: builder.mutation<
      PostDetailResponse,
      {
        id: number;
        visibility?: AdminPostVisibility;
        who_can_comment?: AdminPostCommentPermission;
        reason?: string;
        notify_author?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/posts/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [...MODERATION_TAGS],
    }),

    hideAdminPost: builder.mutation<
      PostDetailResponse,
      { id: number; reason: string; notify_author?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/posts/${id}/hide`,
        method: "POST",
        body,
      }),
      invalidatesTags: [...MODERATION_TAGS],
    }),

    restoreAdminPost: builder.mutation<
      PostDetailResponse,
      { id: number; notify_author?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/posts/${id}/restore`,
        method: "POST",
        body,
      }),
      invalidatesTags: [...MODERATION_TAGS],
    }),

    deleteAdminPost: builder.mutation<
      MessageResponse,
      { id: number; reason?: string; notify_author?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/posts/${id}`,
        method: "DELETE",
        body,
      }),
      invalidatesTags: [...MODERATION_TAGS],
    }),

    bulkModerateAdminPosts: builder.mutation<
      MessageResponse & { data: { processed: number; skipped: number } },
      {
        action: AdminPostBulkAction;
        post_ids: number[];
        reason?: string;
        notify_author?: boolean;
      }
    >({
      query: (body) => ({
        url: "/admin/posts/bulk",
        method: "POST",
        body,
      }),
      invalidatesTags: [...MODERATION_TAGS],
    }),

    deleteAdminPostComment: builder.mutation<
      MessageResponse,
      { commentId: number; reason?: string; notify_author?: boolean }
    >({
      query: ({ commentId, ...body }) => ({
        url: `/admin/posts/comments/${commentId}`,
        method: "DELETE",
        body,
      }),
      invalidatesTags: ["adminPosts", "Post"],
    }),

    deleteAdminPostReply: builder.mutation<
      MessageResponse,
      { replyId: number; reason?: string; notify_author?: boolean }
    >({
      query: ({ replyId, ...body }) => ({
        url: `/admin/posts/replies/${replyId}`,
        method: "DELETE",
        body,
      }),
      invalidatesTags: ["adminPosts", "Post"],
    }),
  }),
});

export const {
  useGetAdminPostsQuery,
  useGetAdminPostDetailsQuery,
  useGetAdminPostCommentsQuery,
  useUpdateAdminPostMutation,
  useHideAdminPostMutation,
  useRestoreAdminPostMutation,
  useDeleteAdminPostMutation,
  useBulkModerateAdminPostsMutation,
  useDeleteAdminPostCommentMutation,
  useDeleteAdminPostReplyMutation,
} = adminPostApi;

export default adminPostApi;

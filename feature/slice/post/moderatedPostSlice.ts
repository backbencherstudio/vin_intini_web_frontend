import baseApiSlice from "../baseApi";

export interface ModeratedPost {
  id: number;
  type: "user" | "group" | "company";
  description: string | null;
  visibility: string;
  media: { id: number; type: "image" | "video"; url: string }[];
  context_name: string | null;
  total_like: number;
  total_comment: number;
  hidden_reason: string | null;
  hidden_at: string | null;
  hidden_at_formatted: string | null;
  created_at: string | null;
  created_at_formatted: string | null;
  /** The author's appeal against the current takedown, if they filed one. */
  appeal: ModerationAppeal | null;
}

export interface ModerationAppeal {
  id: number;
  status: "pending" | "approved" | "rejected";
  message: string;
  /** Moderator's reply, shown once the appeal is decided. */
  response: string | null;
  submitted_at_formatted: string | null;
  decided_at_formatted: string | null;
}

export interface ModeratedPostsResponse {
  success: boolean;
  data: ModeratedPost[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
}

/**
 * The signed-in author's own posts that Trust & Safety has hidden.
 */
const moderatedPostApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getMyModeratedPosts: builder.query<ModeratedPostsResponse, { page?: number; per_page?: number } | void>({
      query: (params) => ({
        url: "/my-moderated-posts",
        params: params ? { ...params } : undefined,
      }),
      providesTags: ["Post"],
    }),
    getMyModeratedPost: builder.query<{ success: boolean; data: ModeratedPost }, number>({
      query: (id) => `/my-moderated-posts/${id}`,
      providesTags: ["Post"],
    }),
    appealModeratedPost: builder.mutation<
      { success: boolean; message: string; data: ModerationAppeal },
      { id: number; message: string }
    >({
      query: ({ id, message }) => ({
        url: `/my-moderated-posts/${id}/appeal`,
        method: "POST",
        body: { message },
      }),
      invalidatesTags: ["Post"],
    }),
  }),
});

export const { useGetMyModeratedPostsQuery, useGetMyModeratedPostQuery, useAppealModeratedPostMutation } =
  moderatedPostApi;

export default moderatedPostApi;

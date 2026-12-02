import baseApiSlice from "../baseApi";

const messageSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getConversationList: builder.query({
      query: (arg: string | { status?: string; search?: string } | undefined) => {
        const status = typeof arg === "string" ? arg : arg?.status ?? "all";
        const search = typeof arg === "object" ? arg?.search?.trim() : "";
        const qs = new URLSearchParams();
        if (status) qs.set("status", status);
        if (search) qs.set("search", search);
        return {
          url: `/conversations?${qs.toString()}`,
          method: "GET",
        };
      },
      providesTags: (_res, _err, arg) => {
        const status = typeof arg === "string" ? arg : arg?.status ?? "all";
        return ["conversationList", { type: "conversationList", id: status }];
      },
    }),
    startConversation: builder.mutation({
      query: (userId) => ({
        url: `/conversations/with/${userId}`,
        method: "POST",
      }),
      invalidatesTags: ["conversationList"],
    }),
    getConversationMessages: builder.query({
      query: (arg: any) => {
        const { id, cursor, afterId } =
          typeof arg === "string" || typeof arg === "number"
            ? { id: arg, cursor: null }
            : (arg ?? {});
        const search = new URLSearchParams();
        search.set("mark_read", "0");
        if (cursor) search.set("cursor", String(cursor));
        if (afterId != null) search.set("after_id", String(afterId));
        const qs = search.toString();
        return {
          url: `/conversations/${id}/messages${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: (_result, _error, arg) => {
        const id =
          typeof arg === "string" || typeof arg === "number" ? arg : arg?.id;
        return id != null
          ? [{ type: "message", id: String(id) }, { type: "message", id: "LIST" }]
          : ["message"];
      },
      keepUnusedDataFor: 600,
    }),
    getUnreadMessagesCount: builder.query({
      query: () => ({
        url: `/conversations/unread-count`,
        method: "GET",
      }),
      providesTags: ["conversationList"],
    }),

    markReadMessage: builder.mutation({
      query: (conversationId) => ({
        url: `/conversations/${conversationId}/mark-read`,
        method: "POST",
      }),
      // Reading affects unread counts/list badges, not the message history.
      invalidatesTags: ["conversationList"],
    }),
    sendMessage: builder.mutation({
      query: ({ conversationId, data }) => ({
        url: `/conversations/${conversationId}/messages`,
        method: "POST",
        body: data,
        formData: true,
      }),
      // The message is inserted optimistically and reconciled from the response.
      // Refetching the whole history here causes a visible loading flash.
      invalidatesTags: ["conversationList"],
    }),
    markUnReadMessage: builder.mutation({
      query: (messageId) => ({
        url: `/conversations/${messageId}/mark-unread`,
        method: "POST",
      }),
      invalidatesTags: ["conversationList"],
    }),
    archiveMessage: builder.mutation({
      query: (messageId) => ({
        url: `/conversations/${messageId}/archive`,
        method: "POST",
      }),
      invalidatesTags: ["conversationList"],
    }),
    reactForeMessage: builder.mutation({
      query: ({ data, messageId }) => ({
        url: `/messages/${messageId}/react`,
        method: "POST",
        body: data,
      }),
    }),
    unarchiveMessage: builder.mutation({
      query: (messageId) => ({
        url: `/conversations/${messageId}/unarchive`,
        method: "POST",
      }),
      invalidatesTags: ["conversationList"],
    }),
    deleteConversation: builder.mutation({
      query: (conversationId) => ({
        url: `/conversations/${conversationId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, conversationId) => [
        "conversationList",
        { type: "message", id: String(conversationId) },
      ],
    }),
    deleteMessage: builder.mutation({
      query: ({ messageId }) => ({
        url: `/messages/${messageId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { conversationId }) => [
        "conversationList",
        { type: "message", id: String(conversationId) },
      ],
    }),
    getBlockedUsers: builder.query({
      query: () => ({
        url: `/safety/blocked-users`,
        method: "GET",
      }),
      providesTags: ["Safety"],
    }),
    blockUser: builder.mutation({
      query: (userId: number | string) => ({
        url: `/users/${userId}/block`,
        method: "POST",
      }),
      invalidatesTags: ["Safety", "conversationList", "industryConversationList"],
    }),
    unblockUser: builder.mutation({
      query: (userId: number | string) => ({
        url: `/users/${userId}/block`,
        method: "DELETE",
      }),
      invalidatesTags: ["Safety", "conversationList", "industryConversationList"],
    }),
    reportUser: builder.mutation({
      query: ({
        userId,
        data,
      }: {
        userId: number | string;
        data: {
          reason: string;
          details?: string;
          conversation_id?: number | string;
          industry_conversation_id?: number | string;
          also_block?: boolean;
        };
      }) => ({
        url: `/users/${userId}/report`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Safety", "conversationList", "industryConversationList"],
    }),
  }),
});

export { messageSlice };

export const {
  useGetConversationListQuery,
  useStartConversationMutation,
  useGetUnreadMessagesCountQuery,
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useMarkReadMessageMutation,
  useSendMessageMutation,
  useMarkUnReadMessageMutation,
  useArchiveMessageMutation,
  useUnarchiveMessageMutation,
  useDeleteConversationMutation,
  useDeleteMessageMutation,
  useReactForeMessageMutation,
  useGetBlockedUsersQuery,
  useBlockUserMutation,
  useUnblockUserMutation,
  useReportUserMutation,
} = messageSlice;

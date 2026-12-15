import baseApiSlice from "../baseApi";

const groupSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMyGroups: builder.query({
      query: (query = "") => ({
        url: `/my-joined-groups${query ? `?${query}` : ""}`,
        method: "GET",
      }),
      providesTags: ["group"],
    }),
    getSuggestionGroups: builder.query({
      query: () => ({
        url: "/groups-suggestions?page=1&limit=5",
        method: "GET",
      }),
      providesTags: ["group"],
    }),
    getMyJoinedGroups: builder.query({
      query: (arg: { query?: string } | Record<string, any> = {}) => {
        if (typeof arg?.query === "string") {
          return {
            url: `/my-joined-groups${arg.query}`,
            method: "GET",
          };
        }
        return {
          url: "/my-joined-groups",
          method: "GET",
          params: arg,
        };
      },
      providesTags: ["group"],
    }),
    getMyCreatedGroups: builder.query({
      query: (arg: { query?: string } | Record<string, any> = {}) => {
        if (typeof arg?.query === "string") {
          return {
            url: `/my-created-groups${arg.query}`,
            method: "GET",
          };
        }
        return {
          url: "/my-created-groups",
          method: "GET",
          params: arg,
        };
      },
      providesTags: ["group"],
    }),
    getViewByIdGroup: builder.query({
      query: ({ id }) => ({
        url: `/group-show/${id}`,
        method: "GET",
      }),
      providesTags: ["group"],
    }),
    getInviteUsersGroup: builder.query({
      query: ({
        id,
        search,
        page = 1,
        per_page = 15,
      }: {
        id: string | number;
        search?: string;
        page?: number;
        per_page?: number;
      }) => ({
        url: `/group-invite-users/${id}`,
        method: "GET",
        params: { page, per_page, ...(search ? { search } : {}) },
      }),
      providesTags: ["group"],
    }),
    getAllInviteGroup: builder.query({
      query: (arg: { query?: string } | Record<string, any> = {}) => {
        if (typeof arg?.query === "string") {
          return {
            url: `/group-invitations/requests?${arg.query}`,
            method: "GET",
          };
        }
        return {
          url: "/group-invitations/requests",
          method: "GET",
          params: arg,
        };
      },
      providesTags: ["group"],
    }),
    joinGroup: builder.mutation({
      query: (groupId) => ({
        url: `/group/join`,
        method: "POST",
        body: groupId,
      }),
      invalidatesTags: ["group"],
    }),
    leaveGroup: builder.mutation({
      query: (groupId) => ({
        url: `/group/leave`,
        method: "POST",
        body: groupId,
      }),
      invalidatesTags: ["group"],
    }),
    createGroup: builder.mutation({
      query: (payload) => ({
        url: `/group-create`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["group"],
    }),
    acceptGroupInvitation: builder.mutation({
      query: ({ invitationId }) => ({
        url: `/group-invitations/${invitationId}/accept`,
        method: "POST",
      }),
      invalidatesTags: ["group"],
    }),
    removeGroupInvitation: builder.mutation({
      query: ({ invitationId }) => ({
        url: `/group-invitations/${invitationId}/ignore`,
        method: "POST",
      }),
      invalidatesTags: ["group"],
    }),
    groupUpdate: builder.mutation({
      query: ({ id, data }) => ({
        url: `/group-update/${id}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["group"],
    }),
    groupInviteUser: builder.mutation({
      query: ({ groupId, payload }) => ({
        url: `/group-invite-user/${groupId}`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["group"],
    }),
    groupLogoUpdate: builder.mutation({
      query: ({ groupId, payload }) => ({
        url: `/group-images/${groupId}`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["group"],
    }),
    toggleGroupNotification: builder.mutation({
      query: ({ groupId, payload }) => ({
        url: `/group/${groupId}/toggle-notification`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["group"],
    }),
    groupBanUser: builder.mutation({
      query: ({ groupId, userId }) => ({
        url: `/groups/${groupId}/ban/${userId}`,
        method: "POST",
      }),
      invalidatesTags: ["group"],
    }),
  }),
});

export const {
  useGetMyCreatedGroupsQuery,
  useGetMyJoinedGroupsQuery,
  useGetMyGroupsQuery,
  useGetSuggestionGroupsQuery,
  useGetViewByIdGroupQuery,
  useJoinGroupMutation,
  useAcceptGroupInvitationMutation,
  useRemoveGroupInvitationMutation,
  useLeaveGroupMutation,
  useCreateGroupMutation,
  useGroupUpdateMutation,
  useGroupLogoUpdateMutation,
  useToggleGroupNotificationMutation,
  useGroupBanUserMutation,
  useGetInviteUsersGroupQuery,
  useGetAllInviteGroupQuery,
  useGroupInviteUserMutation,
} = groupSlice;

import baseApiSlice from "../../baseApi";
import {
  AdminUserDetailsResponse,
  GetLeaveRequestsParams,
  GetLeaveRequestsResponse,
  GetUserOverviewResponse,
  GetUsersParams,
  GetUserInsightsParams,
  GetUsersResponse,
  ToggleUserSuspendResponse,
  UserInsightsResponse,
} from "./userTypes";

const userApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getUserManagementOverview: builder.query<GetUserOverviewResponse, void>({
      query: () => ({
        url: "/admin/user-manage/overview",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    getUsers: builder.query<GetUsersResponse, GetUsersParams | void>({
      query: (params) => ({
        url: "/admin/user-manage/users",
        method: "GET",
        params: params ? params.query : undefined,
      }),
      providesTags: ["User"],
    }),
    getAdminUserDetails: builder.query<AdminUserDetailsResponse, number | string>({
      query: (userId) => ({
        url: `/admin/user-manage/users/${userId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, userId) => [
        { type: "User", id: userId },
      ],
    }),
    getAdminUserInsights: builder.query<UserInsightsResponse, GetUserInsightsParams>({
      query: ({ userId, section, ...params }) => ({
        url: `/admin/user-manage/users/${userId}/insights/${section}`,
        method: "GET",
        params,
      }),
      providesTags: ["User"],
    }),
    toggleUserSuspend: builder.mutation<
      ToggleUserSuspendResponse,
      { userId: number; is_suspended: boolean; reason?: string }
    >({
      query: ({ userId, is_suspended, reason }) => ({
        url: `/admin/user-manage/users/${userId}/toggle-suspend`,
        method: "POST",
        body: { is_suspended, ...(reason ? { reason } : {}) },
      }),
      // Report rows show the owner's suspension state, so refresh them too.
      invalidatesTags: ["User", "userReports"],
    }),
    getLeaveRequests: builder.query<
      GetLeaveRequestsResponse,
      GetLeaveRequestsParams | void
    >({
      query: (params) => ({
        url: "/admin/user-manage/leave-request",
        method: "GET",
        params: params ? params.query : undefined,
      }),
      providesTags: ["User"],
    }),
  }),
});

export const {
  useGetUserManagementOverviewQuery,
  useGetUsersQuery,
  useGetAdminUserDetailsQuery,
  useGetAdminUserInsightsQuery,
  useToggleUserSuspendMutation,
  useGetLeaveRequestsQuery,
} = userApi;
export default userApi;


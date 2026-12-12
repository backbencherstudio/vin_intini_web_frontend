import baseApiSlice from "../../baseApi";
import {
  AdminUserDetailsResponse,
  GetLeaveRequestsParams,
  GetLeaveRequestsResponse,
  GetPlatformContentResponse,
  PlatformContentType,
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
    getPlatformContent: builder.query<
      GetPlatformContentResponse,
      { type: PlatformContentType; search?: string; page?: number; per_page?: number }
    >({
      query: (params) => ({ url: "/admin/user-manage/platform-content", params }),
      providesTags: ["User"],
    }),
    transferPlatformContent: builder.mutation<
      { success: boolean; message: string },
      { type: PlatformContentType; id: number; new_owner_id: number; note?: string }
    >({
      query: ({ type, id, ...body }) => ({
        url: `/admin/user-manage/platform-content/${type}/${id}/transfer`,
        method: "POST",
        body,
      }),
      // The new owner's tier, groups and pages change too.
      invalidatesTags: ["User", "adminGroups", "group"],
    }),
    makePlatformGroupAdmin: builder.mutation<{ success: boolean; message: string }, { groupId: number; user_id: number }>({
      query: ({ groupId, user_id }) => ({
        url: `/admin/user-manage/platform-content/group/${groupId}/admins`,
        method: "POST",
        body: { user_id },
      }),
      invalidatesTags: ["User", "adminGroups", "group"],
    }),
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
    sendOnboardingReminder: builder.mutation<{ success: boolean; message: string }, number>({
      query: (userId) => ({
        url: `/admin/user-manage/users/${userId}/onboarding-reminder`,
        method: "POST",
      }),
      invalidatesTags: ["User"],
    }),
    removeIncompleteSignup: builder.mutation<{ success: boolean; message: string }, { userId: number; reason: string }>({
      query: ({ userId, reason }) => ({
        url: `/admin/user-manage/users/${userId}/incomplete-signup`,
        method: "DELETE",
        body: { reason },
      }),
      invalidatesTags: ["User"],
    }),
    // Account recovery. The member finishes every change from their own inbox.
    sendPasswordResetLink: builder.mutation<
      { success: boolean; message: string },
      { userId: number; signOutEverywhere?: boolean }
    >({
      query: ({ userId, signOutEverywhere }) => ({
        url: `/admin/user-manage/users/${userId}/password-reset`,
        method: "POST",
        body: { sign_out_everywhere: Boolean(signOutEverywhere) },
      }),
      invalidatesTags: ["User"],
    }),
    signOutEverywhere: builder.mutation<{ success: boolean; message: string }, number>({
      query: (userId) => ({
        url: `/admin/user-manage/users/${userId}/sign-out-everywhere`,
        method: "POST",
      }),
      invalidatesTags: ["User"],
    }),
    requestEmailChange: builder.mutation<
      { success: boolean; message: string },
      { userId: number; email: string; reason: string }
    >({
      query: ({ userId, email, reason }) => ({
        url: `/admin/user-manage/users/${userId}/email-change`,
        method: "POST",
        body: { email, reason },
      }),
      invalidatesTags: ["User"],
    }),
    cancelEmailChange: builder.mutation<{ success: boolean; message: string }, number>({
      query: (userId) => ({
        url: `/admin/user-manage/users/${userId}/email-change`,
        method: "DELETE",
      }),
      invalidatesTags: ["User"],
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
  useSendOnboardingReminderMutation,
  useRemoveIncompleteSignupMutation,
  useSendPasswordResetLinkMutation,
  useSignOutEverywhereMutation,
  useRequestEmailChangeMutation,
  useCancelEmailChangeMutation,
  useGetLeaveRequestsQuery,
  useGetPlatformContentQuery,
  useTransferPlatformContentMutation,
  useMakePlatformGroupAdminMutation,
} = userApi;
export default userApi;


const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://vini.softvenceomegaforce.cloud/api";

/**
 * Download every user matching the filters as CSV. The server streams the file,
 * so this is not a cached RTK query. Returns how many rows matched and the cap,
 * so the caller can say when the file was cut short.
 */
export async function downloadUsersCsv(
  query: Record<string, string | undefined>,
): Promise<{ total: number; limit: number }> {
  const { getToken } = await import("@/lib/token");
  const { refreshAccessTokenOnce, browserTimeZone } = await import("@/feature/slice/baseApi");
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });

  const request = (token: string | null) => {
    const headers: Record<string, string> = { Accept: "text/csv" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const timeZone = browserTimeZone();
    if (timeZone) headers["X-Timezone"] = timeZone;
    return fetch(`${API_BASE_URL}/admin/user-manage/users/export?${params.toString()}`, {
      credentials: "include",
      headers,
    });
  };

  let response = await request(await getToken());
  if (response.status === 401) {
    // Same silent refresh as every other API call, then one retry.
    const refreshed = await refreshAccessTokenOnce();
    if (refreshed) response = await request(refreshed);
  }
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "Too many exports. Try again in a minute."
        : response.status === 401
          ? "Your session expired. Sign in again to export."
          : "Export failed.",
    );
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const fileName = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "users.csv";
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);

  return {
    total: Number(response.headers.get("X-Export-Total")) || 0,
    limit: Number(response.headers.get("X-Export-Limit")) || 0,
  };
}

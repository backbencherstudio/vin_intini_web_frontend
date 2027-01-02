
import baseApiSlice from "../baseApi";

export type NotificationChannelKey = "in_app" | "push" | "email";

export type NotificationPreferenceCategory = {
  key: string;
  label: string;
  description: string;
  locked: boolean;
  /** null: the category does not send on this channel. */
  channels: Record<NotificationChannelKey, boolean | null>;
};

export type NotificationPreferencesResponse = {
  success: boolean;
  message?: string;
  data: {
    channels: { key: NotificationChannelKey; label: string; description: string }[];
    categories: NotificationPreferenceCategory[];
  };
};

export type NotificationPreferenceChoice = {
  category: string;
  channel: NotificationChannelKey;
  enabled: boolean;
};

const notificationSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: ({ page = 1, limit = 20 }: { page?: number; limit?: number } = {}) => ({
        url: `/notifications`,
        method: "GET",
        params: { page, limit },
      }),
      providesTags: ['Notifications'],
    }),
    getNotificationCount: builder.query({
      query: () => ({
        url: `/notifications/unread-count`,
        method: "GET",
      }),
      providesTags: ['Notifications'],
    }),
    updateNotificationReadStatus: builder.mutation({
      query: () => ({
        url: `/notifications/mark-all-as-read`,
        method: "POST",
      }),
      invalidatesTags: ['Notifications'],
    }),
    clearNotifications: builder.mutation({
      query: () => ({
        url: `/notifications`,
        method: "DELETE",
      }),
      invalidatesTags: ['Notifications'],
    }),
    // Settings > Notifications: which categories reach the member on which channel.
    getNotificationPreferences: builder.query<NotificationPreferencesResponse, void>({
      query: () => ({
        url: `/user/notification-preferences`,
        method: "GET",
      }),
      keepUnusedDataFor: 0,
    }),
    updateNotificationPreferences: builder.mutation<
      NotificationPreferencesResponse,
      { preferences: NotificationPreferenceChoice[] }
    >({
      query: (body) => ({
        url: `/user/notification-preferences`,
        method: "PUT",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(
          notificationSlice.util.updateQueryData(
            "getNotificationPreferences",
            undefined,
            () => data,
          ),
        );
      },
    }),
  }),
});

export const { 
  useGetNotificationsQuery, 
  useGetNotificationCountQuery, 
  useUpdateNotificationReadStatusMutation ,
  useClearNotificationsMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = notificationSlice;
import baseApiSlice from "../../baseApi";

/** Notification stored for administrators. Reports and appeals are the first kinds; more can be added. */
export interface AdminNotificationData {
  audience: "admin";
  alert_kind: "report" | "appeal" | "billing" | "account" | (string & {});
  /** For account alerts: email_changed. */
  account_event?: string;
  /** For billing alerts: subscription_started, subscription_canceled, payment_failed, ... */
  billing_event?: string;
  title: string;
  message: string;
  is_high_priority?: boolean;
  action_url?: string;
  report_id?: number;
  reportable_type?: string;
  reportable_label?: string;
  reason?: string;
  reason_label?: string;
  open_reports_on_item?: number;
  appeal_id?: number;
  post_id?: number;
}

export interface AdminNotification {
  id: string;
  type: string;
  data: AdminNotificationData;
  read_at: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminNotificationsResponse {
  success: boolean;
  data: AdminNotification[];
  stats: { total_notifications: number; unread_notifications: number };
  total: number;
  current_page: number;
  last_page: number;
}

const adminNotificationApi = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminNotifications: builder.query<AdminNotificationsResponse, { page?: number; limit?: number; unread_only?: boolean } | void>({
      query: (params) => ({ url: "/admin/notifications", params: params ? { ...params } : undefined }),
      providesTags: ["adminNotifications"],
    }),
    getAdminNotificationUnreadCount: builder.query<{ data: { unread_count: number } }, void>({
      query: () => "/admin/notifications/unread-count",
      providesTags: ["adminNotifications"],
    }),
    markAdminNotificationRead: builder.mutation<unknown, string>({
      query: (id) => ({ url: `/admin/notifications/${id}/mark-as-read`, method: "POST" }),
      invalidatesTags: ["adminNotifications"],
    }),
    markAllAdminNotificationsRead: builder.mutation<unknown, void>({
      query: () => ({ url: "/admin/notifications/mark-all-as-read", method: "POST" }),
      invalidatesTags: ["adminNotifications"],
    }),
  }),
});

export const {
  useGetAdminNotificationsQuery,
  useGetAdminNotificationUnreadCountQuery,
  useMarkAdminNotificationReadMutation,
  useMarkAllAdminNotificationsReadMutation,
} = adminNotificationApi;

export default adminNotificationApi;

import baseApiSlice from "../../baseApi";

export type OfferEmailPayload = {
  subject: string;
  heading: string;
  message: string;
  button_label?: string;
  button_url?: string;
  /** true: send only to the signed-in admin, to check it first. */
  test?: boolean;
};

export type MemberEmailStatus = "sending" | "sent" | "failed";

export type MemberEmailSummary = {
  id: number;
  subject: string;
  status: MemberEmailStatus;
  recipient_count: number;
  sent_count: number;
  sent_by: string | null;
  created_at: string;
  next_batch_at: string | null;
  finished_at: string | null;
};

export type MemberEmailDetail = MemberEmailSummary & {
  heading: string;
  message: string;
  button_label: string | null;
  button_url: string | null;
  html: string;
};

export type MemberEmailRecipient = {
  user_id: number;
  name: string;
  email: string | null;
  sent_at: string;
};

export type Pagination = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
};

export const memberEmailApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getOfferAudience: builder.query<
      {
        success: boolean;
        data: {
          recipients: number;
          daily_limit: number;
          remaining_today: number;
        };
      },
      void
    >({
      query: () => "/admin/member-emails/offer/audience",
      keepUnusedDataFor: 0,
      providesTags: ["MemberEmails"],
    }),
    previewOfferEmail: builder.mutation<
      {
        success: boolean;
        data: { subject: string; html: string; button_url_invalid: boolean };
      },
      Omit<OfferEmailPayload, "test">
    >({
      query: (body) => ({
        url: "/admin/member-emails/offer/preview",
        method: "POST",
        body,
      }),
    }),
    sendOfferEmail: builder.mutation<
      {
        success: boolean;
        message: string;
        data?: { id: number; recipients: number; today: number };
      },
      OfferEmailPayload
    >({
      query: (body) => ({
        url: "/admin/member-emails/offer",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, body) =>
        body.test ? [] : ["MemberEmails"],
    }),
    getMemberEmails: builder.query<
      { success: boolean; data: MemberEmailSummary[]; pagination: Pagination },
      { page: number }
    >({
      query: ({ page }) => ({
        url: "/admin/member-emails",
        params: { page, per_page: 10 },
      }),
      keepUnusedDataFor: 0,
      providesTags: ["MemberEmails"],
    }),
    getMemberEmail: builder.query<
      { success: boolean; data: MemberEmailDetail },
      number
    >({
      query: (id) => `/admin/member-emails/${id}`,
      keepUnusedDataFor: 0,
      providesTags: ["MemberEmails"],
    }),
    getMemberEmailRecipients: builder.query<
      {
        success: boolean;
        data: MemberEmailRecipient[];
        pagination: Pagination;
      },
      { id: number; page: number; search: string }
    >({
      query: ({ id, page, search }) => ({
        url: `/admin/member-emails/${id}/recipients`,
        params: { page, per_page: 20, search: search || undefined },
      }),
      keepUnusedDataFor: 0,
      providesTags: ["MemberEmails"],
    }),
  }),
});

export const {
  useGetOfferAudienceQuery,
  usePreviewOfferEmailMutation,
  useSendOfferEmailMutation,
  useGetMemberEmailsQuery,
  useGetMemberEmailQuery,
  useGetMemberEmailRecipientsQuery,
} = memberEmailApi;

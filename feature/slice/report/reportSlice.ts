import baseApiSlice from "../baseApi";

export type ReportableEntityType =
  | "user"
  | "post"
  | "job"
  | "product"
  | "publication"
  | "industry"
  | "message"
  | "industry_message"
  | "comment"
  | "reply"
  | "group";

export type ReportReasonValue =
  | "spam"
  | "harassment"
  | "inappropriate"
  | "scam"
  | "impersonation"
  | "misinformation"
  | "copyright"
  | "hate_speech"
  | "other";

export interface SubmitReportPayload {
  reportable_type: ReportableEntityType;
  reportable_id: number | string;
  reason: ReportReasonValue;
  details?: string;
  conversation_id?: number | null;
  industry_conversation_id?: number | null;
  also_block?: boolean;
}

export interface SubmitReportResponse {
  success: boolean;
  message: string;
  data: {
    report_id: number;
    reportable_type: ReportableEntityType;
    reportable_id: number;
    blocked: boolean;
  };
}

/** A report the signed-in member filed, as shown on "My reports". */
export interface MyReport {
  id: number;
  type: ReportableEntityType;
  type_label: string;
  target_title: string | null;
  reason: ReportReasonValue;
  reason_label: string;
  details: string | null;
  state: "in_review" | "closed";
  outcome: "action_taken" | "resolved" | "no_violation" | null;
  submitted_at: string | null;
  submitted_at_formatted: string | null;
  decided_at_formatted: string | null;
}

export interface MyReportsResponse {
  success: boolean;
  data: MyReport[];
  pagination: { current_page: number; per_page: number; total: number; last_page: number };
}

export const reportSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMyReports: builder.query<MyReportsResponse, { page?: number; per_page?: number } | void>({
      query: (params) => ({ url: "/my-reports", params: params ? { ...params } : undefined }),
      providesTags: ["Safety"],
    }),
    submitReport: builder.mutation<SubmitReportResponse, SubmitReportPayload>({
      query: (body) => ({
        url: "/reports",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "Safety",
        "conversationList",
        "industryConversationList",
        "userReports",
      ],
    }),
  }),
});

export const { useSubmitReportMutation, useGetMyReportsQuery } = reportSlice;

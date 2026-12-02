import baseApiSlice from "../baseApi";

export type ReportableEntityType =
  | "user"
  | "post"
  | "job"
  | "product"
  | "publication"
  | "industry"
  | "message"
  | "industry_message";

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

export const reportSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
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

export const { useSubmitReportMutation } = reportSlice;

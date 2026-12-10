import baseApiSlice from "../../baseApi";

export interface AdminPagination {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from?: number | null;
  to?: number | null;
}

export interface InstitutionReport {
  sl_no: number;
  id: number | string;
  institution_name: string;
  is_verified: boolean;
  total_students: number;
  completed_programs: number;
  present_students: number;
}

export interface InstitutionReportsResponse {
  success: boolean;
  data: InstitutionReport[];
  summary?: {
    pending_count: number;
    verified_count: number;
  };
  pagination: AdminPagination;
}

export interface InstitutionStudent {
  sl_no: number;
  student_image: string | null;
  student_name: string | null;
  student_email: string | null;
  program: string | null;
  field: string | null;
  academic_period: string;
  status: "Present" | "Completed";
}

export interface InstitutionStudentsResponse {
  success: boolean;
  institution: { id: number | string; logo: string | null; name: string };
  data: InstitutionStudent[];
  pagination: AdminPagination;
}

export interface ContactMessage {
  sl_no: number;
  id: number | string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  address: string | null;
  status?: "unread" | "read" | "replied";
  admin_note?: string | null;
  created_at?: string;
  created_at_formatted?: string;
  created_at_human?: string;
  read_at?: string | null;
  replied_at?: string | null;
}

export interface ContactMessagesSummary {
  total_messages: number;
  unread_messages: number;
  read_messages: number;
  replied_messages: number;
  today_messages: number;
}

export interface ContactMessagesResponse {
  success: boolean;
  message?: string;
  data: ContactMessage[];
  summary?: ContactMessagesSummary;
  pagination: AdminPagination;
}

export interface GetContactMessagesParams {
  search?: string;
  status?: string;
  page?: number;
  per_page?: number;
}

export interface ExperienceCompanyItem {
  sl_no: number;
  id: number | string;
  name: string;
  is_verified: boolean;
  total_experiences: number;
}

export interface ExperienceCompaniesResponse {
  success: boolean;
  data: ExperienceCompanyItem[];
  summary?: {
    pending_count: number;
    verified_count: number;
  };
  pagination: AdminPagination;
}

export interface AdminSkillItem {
  sl_no: number;
  id: number | string;
  name: string;
  is_verified: boolean;
  usage_count: number;
}

export interface AdminSkillsResponse {
  success: boolean;
  data: AdminSkillItem[];
  summary?: {
    pending_count: number;
    verified_count: number;
  };
  pagination: AdminPagination;
}

export type UserReportStatus = "pending" | "reviewed" | "resolved" | "dismissed";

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

export type ModerationActionType =
  | "none"
  | "remove_content"
  | "suspend_owner"
  | "remove_content_and_suspend_owner";

export type UserReportReason =
  | "spam"
  | "harassment"
  | "inappropriate"
  | "scam"
  | "impersonation"
  | "misinformation"
  | "copyright"
  | "hate_speech"
  | "other";

export interface ReportParticipantSummary {
  id: number;
  name: string;
  username?: string | null;
  email?: string | null;
  profile_image_url?: string | null;
  is_suspended?: boolean;
  is_deleted?: boolean;
}

export interface ReportContextMessage {
  id: number;
  sender_id: number;
  sender_name: string;
  is_reported_user: boolean;
  is_reported_message?: boolean;
  type: string;
  message?: string | null;
  file_name?: string | null;
  created_at_formatted?: string | null;
}

export interface ReportTargetPreview {
  type: ReportableEntityType | string;
  type_label: string;
  id: number | null;
  exists: boolean;
  is_removed: boolean;
  title: string;
  subtitle?: string | null;
  excerpt?: string | null;
  image_url?: string | null;
  status?: string | null;
  public_url?: string | null;
  /** Comments and replies: the post they belong to. */
  post_id?: number | null;
}

export interface AdminUserReport {
  sl_no: number;
  id: number;
  reportable_type: ReportableEntityType | string;
  reportable_label: string;
  reportable_id: number | null;
  reason: UserReportReason | string;
  reason_label: string;
  /** Harassment, hate speech and scams are reviewed first. */
  is_high_priority?: boolean;
  details: string | null;
  status: UserReportStatus;
  moderation_action?: ModerationActionType | string | null;
  admin_note: string | null;
  conversation_id: number | null;
  industry_conversation_id: number | null;
  is_blocked_by_reporter: boolean;
  total_reports_against: number;
  total_reports_on_target?: number;
  /** Other undecided reports about the same item (detail endpoint only). */
  open_related_reports?: number;
  target_preview?: ReportTargetPreview | null;
  reporter: ReportParticipantSummary | null;
  reported_user: ReportParticipantSummary | null;
  reviewer: { id: number; name: string } | null;
  /** Moderator who owns the report, if any. */
  assignee?: ReportAssignee | null;
  assigned_at?: string | null;
  reviewed_at: string | null;
  reviewed_at_formatted: string | null;
  created_at: string | null;
  created_at_formatted: string | null;
  created_at_human: string | null;
  context_source?: "conversation" | "industry_conversation" | null;
  recent_messages?: ReportContextMessage[];
}

export interface UserReportsSummary {
  total_reports: number;
  /** Pending + reviewed: everything waiting for a decision. */
  open_reports?: number;
  high_priority_open?: number;
  pending_reports: number;
  reviewed_reports: number;
  resolved_reports: number;
  dismissed_reports: number;
  today_reports: number;
  assigned_to_me_open?: number;
  unassigned_open?: number;
  by_type?: Record<string, number>;
}

export interface ReportAssignee {
  id: number;
  name: string;
  profile_image_url?: string | null;
}

export interface ReportModerator extends ReportAssignee {
  email?: string | null;
}

/** "me", "unassigned" or a moderator id. */
export type ReportAssignmentFilter = "all" | "me" | "unassigned" | `${number}`;

export type ReportBulkAction = "resolve" | "dismiss" | "assign";

export interface UserReportsResponse {
  success: boolean;
  message?: string;
  data: AdminUserReport[];
  summary?: UserReportsSummary;
  pagination: AdminPagination;
}

export interface GetUserReportsParams {
  search?: string;
  status?: string;
  reason?: string;
  reportable_type?: string;
  assigned?: ReportAssignmentFilter;
  /** newest (default) · oldest (longest waiting) · priority (harmful reasons first, then oldest). */
  sort?: ReportSortOrder;
  page?: number;
  per_page?: number;
}

export type ReportSortOrder = "newest" | "oldest" | "priority";

export const adminReportApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getInstitutionReports: builder.query<
      InstitutionReportsResponse,
      { search?: string; status?: "all" | "pending" | "verified"; page?: number } | void
    >({
      query: (params) => ({ url: "/admin/institution-report", params: params ? { ...params } : undefined }),
      providesTags: ["institutionReports"],
    }),
    createInstitution: builder.mutation<
      { success: boolean; message: string; data: any },
      { name: string; is_verified?: boolean }
    >({
      query: (body) => ({
        url: "/admin/institution-report",
        method: "POST",
        body,
      }),
      invalidatesTags: ["institutionReports"],
    }),
    updateInstitutionStatus: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; is_verified: boolean }
    >({
      query: ({ id, is_verified }) => ({
        url: `/admin/institution-report/${id}/status`,
        method: "PATCH",
        body: { is_verified },
      }),
      invalidatesTags: ["institutionReports"],
    }),
    renameInstitution: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; name: string; is_verified?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/institution-report/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["institutionReports"],
    }),
    mergeInstitution: builder.mutation<
      { success: boolean; message: string },
      { id: number | string; target_institution_id: number | string }
    >({
      query: ({ id, target_institution_id }) => ({
        url: `/admin/institution-report/${id}/merge`,
        method: "POST",
        body: { target_institution_id },
      }),
      invalidatesTags: ["institutionReports"],
    }),
    deleteInstitution: builder.mutation<
      { success: boolean; message: string },
      number | string
    >({
      query: (id) => ({
        url: `/admin/institution-report/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["institutionReports"],
    }),
    getInstitutionStudents: builder.query<InstitutionStudentsResponse, { id: number | string; search?: string; status?: "present" | "completed"; page?: number; per_page?: number }>({
      query: ({ id, ...params }) => ({ url: `/admin/institution-report/students/${id}`, params }),
    }),
    getContactMessages: builder.query<ContactMessagesResponse, GetContactMessagesParams | void>({
      query: (params) => ({ url: "/admin/contact-us", params: params ? { ...params } : undefined }),
      providesTags: ["contactMessages"],
    }),
    getContactMessageDetails: builder.query<{ success: boolean; data: ContactMessage }, number | string>({
      query: (id) => ({ url: `/admin/contact-us/${id}` }),
      providesTags: ["contactMessages"],
    }),
    markContactMessageStatus: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; status: "unread" | "read" | "replied" }
    >({
      query: ({ id, status }) => ({
        url: `/admin/contact-us/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["contactMessages"],
    }),
    deleteContactMessage: builder.mutation<{ success: boolean; message: string }, number | string>({
      query: (id) => ({
        url: `/admin/contact-us/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["contactMessages"],
    }),
    updateContactMessageNote: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; admin_note: string }
    >({
      query: ({ id, admin_note }) => ({
        url: `/admin/contact-us/${id}/note`,
        method: "PATCH",
        body: { admin_note },
      }),
      invalidatesTags: ["contactMessages"],
    }),
    getExperienceCompanies: builder.query<
      ExperienceCompaniesResponse,
      { search?: string; status?: "all" | "pending" | "verified"; page?: number } | void
    >({
      query: (params) => ({
        url: "/admin/experience-companies",
        params: params ? { ...params } : undefined,
      }),
      providesTags: ["experienceCompanies"],
    }),
    createExperienceCompany: builder.mutation<
      { success: boolean; message: string; data: any },
      { name: string; is_verified?: boolean }
    >({
      query: (body) => ({
        url: "/admin/experience-companies",
        method: "POST",
        body,
      }),
      invalidatesTags: ["experienceCompanies"],
    }),
    updateExperienceCompanyStatus: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; is_verified: boolean }
    >({
      query: ({ id, is_verified }) => ({
        url: `/admin/experience-companies/${id}/status`,
        method: "PATCH",
        body: { is_verified },
      }),
      invalidatesTags: ["experienceCompanies"],
    }),
    renameExperienceCompany: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; name: string; is_verified?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/experience-companies/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["experienceCompanies"],
    }),
    mergeExperienceCompany: builder.mutation<
      { success: boolean; message: string },
      { id: number | string; target_company_id: number | string }
    >({
      query: ({ id, target_company_id }) => ({
        url: `/admin/experience-companies/${id}/merge`,
        method: "POST",
        body: { target_company_id },
      }),
      invalidatesTags: ["experienceCompanies"],
    }),
    deleteExperienceCompany: builder.mutation<
      { success: boolean; message: string },
      number | string
    >({
      query: (id) => ({
        url: `/admin/experience-companies/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["experienceCompanies"],
    }),
    getAdminSkills: builder.query<
      AdminSkillsResponse,
      { search?: string; status?: "all" | "pending" | "verified"; page?: number } | void
    >({
      query: (params) => ({
        url: "/admin/skills",
        params: params ? { ...params } : undefined,
      }),
      providesTags: ["adminSkills"],
    }),
    createAdminSkill: builder.mutation<
      { success: boolean; message: string; data: any },
      { name: string; is_verified?: boolean }
    >({
      query: (body) => ({
        url: "/admin/skills",
        method: "POST",
        body,
      }),
      invalidatesTags: ["adminSkills"],
    }),
    updateAdminSkillStatus: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; is_verified: boolean }
    >({
      query: ({ id, is_verified }) => ({
        url: `/admin/skills/${id}/status`,
        method: "PATCH",
        body: { is_verified },
      }),
      invalidatesTags: ["adminSkills"],
    }),
    renameAdminSkill: builder.mutation<
      { success: boolean; message: string; data: any },
      { id: number | string; name: string; is_verified?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/skills/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["adminSkills"],
    }),
    mergeAdminSkill: builder.mutation<
      { success: boolean; message: string },
      { id: number | string; target_skill_id: number | string }
    >({
      query: ({ id, target_skill_id }) => ({
        url: `/admin/skills/${id}/merge`,
        method: "POST",
        body: { target_skill_id },
      }),
      invalidatesTags: ["adminSkills"],
    }),
    deleteAdminSkill: builder.mutation<
      { success: boolean; message: string },
      number | string
    >({
      query: (id) => ({
        url: `/admin/skills/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["adminSkills"],
    }),
    getAdminUserReports: builder.query<
      UserReportsResponse,
      GetUserReportsParams | void
    >({
      query: (params) => ({
        url: "/admin/user-manage/reports",
        params: params ? { ...params } : undefined,
      }),
      providesTags: ["userReports"],
    }),
    getAdminUserReportDetails: builder.query<
      { success: boolean; data: AdminUserReport },
      number | string
    >({
      query: (id) => `/admin/user-manage/reports/${id}`,
      providesTags: (_result, _error, id) => [{ type: "userReports", id }],
    }),
    updateAdminUserReportStatus: builder.mutation<
      { success: boolean; message: string; data: AdminUserReport },
      {
        id: number | string;
        status: UserReportStatus;
        admin_note?: string;
        suspend_user?: boolean;
        moderation_action?: ModerationActionType;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/user-manage/reports/${id}/status`,
        method: "PATCH",
        body,
      }),
      // A decision can take content down or suspend its owner, so refresh every affected view.
      invalidatesTags: ["userReports", "User", "adminPosts", "Post", "adminJobs", "adminProducts", "publication", "partner", "adminGroups"],
    }),
    getReportModerators: builder.query<{ success: boolean; data: ReportModerator[]; current_moderator_id: number | null }, void>({
      query: () => "/admin/user-manage/reports/moderators",
      keepUnusedDataFor: 600,
    }),
    assignAdminUserReport: builder.mutation<
      { success: boolean; message: string; data: { id: number; assignee: ReportAssignee | null; assigned_at: string | null } },
      { id: number; assignee_id: number | null }
    >({
      query: ({ id, assignee_id }) => ({
        url: `/admin/user-manage/reports/${id}/assign`,
        method: "POST",
        body: { assignee_id },
      }),
      invalidatesTags: ["userReports"],
    }),
    bulkAdminUserReports: builder.mutation<
      { success: boolean; message: string; updated: number; skipped: number },
      { ids: number[]; action: ReportBulkAction; assignee_id?: number | null; admin_note?: string }
    >({
      query: (body) => ({
        url: "/admin/user-manage/reports/bulk",
        method: "POST",
        body,
      }),
      invalidatesTags: ["userReports"],
    }),
    updateAdminUserReportNote: builder.mutation<
      { success: boolean; message: string; data: { id: number; admin_note: string | null } },
      { id: number | string; admin_note: string }
    >({
      query: ({ id, admin_note }) => ({
        url: `/admin/user-manage/reports/${id}/note`,
        method: "PATCH",
        body: { admin_note },
      }),
      invalidatesTags: ["userReports"],
    }),
    deleteAdminUserReport: builder.mutation<
      { success: boolean; message: string },
      number | string
    >({
      query: (id) => ({
        url: `/admin/user-manage/reports/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["userReports"],
    }),
    getAdminAppeals: builder.query<AdminAppealsResponse, { status?: AppealStatusFilter; page?: number; per_page?: number } | void>({
      query: (params) => ({ url: "/admin/user-manage/appeals", params: params ? { ...params } : undefined }),
      providesTags: ["userReports"],
    }),
    decideAdminAppeal: builder.mutation<
      { success: boolean; message: string; data: AdminAppeal },
      { id: number; decision: "approve" | "reject"; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/user-manage/appeals/${id}/decide`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["userReports", "adminPosts", "Post", "User"],
    }),
  }),
});

export type AppealStatusFilter = "pending" | "approved" | "rejected" | "all";

/** A member's request to re-review a takedown (currently hidden posts). */
export interface AdminAppeal {
  id: number;
  status: "pending" | "approved" | "rejected";
  message: string;
  admin_note: string | null;
  submitted_at_formatted: string | null;
  decided_at_formatted: string | null;
  reviewer: string | null;
  member: ReportParticipantSummary | null;
  post: {
    id: number;
    excerpt: string;
    is_hidden: boolean;
    hidden_reason: string | null;
    hidden_at_formatted: string | null;
  } | null;
}

export interface AdminAppealsResponse {
  success: boolean;
  summary: { pending: number; approved: number; rejected: number };
  data: AdminAppeal[];
  pagination: AdminPagination;
}

export const {
  useGetAdminAppealsQuery,
  useDecideAdminAppealMutation,
  useGetInstitutionReportsQuery,
  useCreateInstitutionMutation,
  useUpdateInstitutionStatusMutation,
  useRenameInstitutionMutation,
  useMergeInstitutionMutation,
  useDeleteInstitutionMutation,
  useGetInstitutionStudentsQuery,
  useGetExperienceCompaniesQuery,
  useCreateExperienceCompanyMutation,
  useUpdateExperienceCompanyStatusMutation,
  useRenameExperienceCompanyMutation,
  useMergeExperienceCompanyMutation,
  useDeleteExperienceCompanyMutation,
  useGetAdminSkillsQuery,
  useCreateAdminSkillMutation,
  useUpdateAdminSkillStatusMutation,
  useRenameAdminSkillMutation,
  useMergeAdminSkillMutation,
  useDeleteAdminSkillMutation,
  useGetContactMessagesQuery,
  useGetContactMessageDetailsQuery,
  useMarkContactMessageStatusMutation,
  useDeleteContactMessageMutation,
  useUpdateContactMessageNoteMutation,
  useGetAdminUserReportsQuery,
  useGetAdminUserReportDetailsQuery,
  useUpdateAdminUserReportStatusMutation,
  useUpdateAdminUserReportNoteMutation,
  useDeleteAdminUserReportMutation,
  useGetReportModeratorsQuery,
  useAssignAdminUserReportMutation,
  useBulkAdminUserReportsMutation,
} = adminReportApi;

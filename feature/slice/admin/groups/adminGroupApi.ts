import baseApiSlice from "../../baseApi";

export interface AdminGroupPerson {
  id: number;
  name: string;
  username?: string | null;
  email?: string | null;
  profile_image_url?: string | null;
  is_deleted?: boolean;
}

export interface AdminGroup {
  id: number;
  name: string;
  slug: string | null;
  logo_url: string | null;
  type: "public" | "private" | string;
  discoverability: "listed" | "unlisted" | string;
  members_count: number;
  posts_count: number;
  reports_count: number;
  open_reports_count: number;
  creator: AdminGroupPerson | null;
  is_suspended: boolean;
  suspended_at: string | null;
  suspended_at_formatted: string | null;
  suspension_reason: string | null;
  public_url: string;
  created_at: string | null;
  created_at_formatted: string | null;
}

export interface AdminGroupDetail extends AdminGroup {
  description: string | null;
  rules: string | null;
  location: string | null;
  industry: string[];
  cover_photo_url: string | null;
  allow_member_invites: boolean;
  require_post_approval: boolean;
  suspended_by: AdminGroupPerson | null;
  counts: {
    active_members: number;
    banned_members: number;
    pending_invitations: number;
    posts: number;
    hidden_posts: number;
    posts_last_30_days: number;
    reports: number;
    open_reports: number;
  };
  admins: AdminGroupPerson[];
}

export interface AdminGroupMember extends AdminGroupPerson {
  role: "admin" | "moderator" | "member" | string;
  status: "active" | "banned" | string;
  is_creator: boolean;
  is_suspended: boolean;
  joined_at: string | null;
  joined_at_formatted: string | null;
}

export interface AdminGroupsSummary {
  total_groups: number;
  public_groups: number;
  private_groups: number;
  suspended_groups: number;
  reported_groups: number;
  new_this_month: number;
}

export interface AdminGroupsPagination {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from?: number | null;
  to?: number | null;
}

export type AdminGroupStatusFilter = "all" | "active" | "suspended" | "reported";
export type AdminGroupSort = "newest" | "oldest" | "members" | "reports";

export interface GetAdminGroupsParams {
  search?: string;
  status?: AdminGroupStatusFilter;
  type?: "all" | "public" | "private";
  sort?: AdminGroupSort;
  page?: number;
  per_page?: number;
}

const adminGroupApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminGroups: builder.query<
      { success: boolean; summary: AdminGroupsSummary; data: AdminGroup[]; pagination: AdminGroupsPagination },
      GetAdminGroupsParams | void
    >({
      query: (params) => ({ url: "/admin/groups", params: params ? { ...params } : undefined }),
      providesTags: ["adminGroups"],
    }),
    getAdminGroup: builder.query<{ success: boolean; data: AdminGroupDetail }, number>({
      query: (id) => `/admin/groups/${id}`,
      providesTags: ["adminGroups"],
    }),
    getAdminGroupMembers: builder.query<
      { success: boolean; data: AdminGroupMember[]; pagination: AdminGroupsPagination },
      { id: number; search?: string; status?: "all" | "active" | "banned"; page?: number; per_page?: number }
    >({
      query: ({ id, ...params }) => ({ url: `/admin/groups/${id}/members`, params }),
      providesTags: ["adminGroups"],
    }),
    suspendAdminGroup: builder.mutation<{ success: boolean; message: string; data: AdminGroup }, { id: number; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/groups/${id}/suspend`, method: "POST", body: { reason } }),
      // Suspending settles the group's reports and hides its posts.
      invalidatesTags: ["adminGroups", "userReports", "adminPosts", "Post", "group"],
    }),
    restoreAdminGroup: builder.mutation<{ success: boolean; message: string; data: AdminGroup }, number>({
      query: (id) => ({ url: `/admin/groups/${id}/restore`, method: "POST" }),
      invalidatesTags: ["adminGroups", "userReports", "adminPosts", "Post", "group"],
    }),
  }),
});

export const {
  useGetAdminGroupsQuery,
  useGetAdminGroupQuery,
  useGetAdminGroupMembersQuery,
  useSuspendAdminGroupMutation,
  useRestoreAdminGroupMutation,
} = adminGroupApi;

export default adminGroupApi;

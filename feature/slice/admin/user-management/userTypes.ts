export type UserTier = "basic" | "premium" | "pro_industry" | string;

export type UserStatus = "active" | "suspended" | "deletion_pending" | "incomplete" | "all";

/** Server-side sort orders for the user directory. */
export type UserSort = "newest" | "oldest" | "name_asc" | "name_desc" | "last_active";

export interface Pagination {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from?: number | null;
  to?: number | null;
}

export interface UserPlan {
  id: number;
  name: string;
  plan_type: string;
  billing_rate: string;
  billing_cycle: "monthly" | "yearly" | string;
  status: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  subscription_id?: number;
  is_complimentary?: boolean;
}

export interface UserCompany {
  id: number;
  name: string;
  slug: string;
  industry: string;
  logo: string | null;
  website: string | null;
  company_size: string | null;
}

export interface User {
  sl_no?: number;
  id: number;
  full_name: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  mobile: string | null;
  profile_image_url: string | null;
  title: string | null;
  location: string | null;
  profession?: string[] | string | null;
  status: "active" | "suspended" | "deletion_pending" | string;
  is_suspended: boolean;
  is_deleted?: boolean;
  suspended_at: string | null;
  suspension_reason?: string | null;
  is_verified: boolean;
  /** ISO time of the last sign-in, if any. */
  last_active_at?: string | null;
  /** Reports against this member still waiting for a decision. */
  open_reports_against?: number;
  /** False for people who signed up but never finished their profile. */
  onboarding_complete?: boolean | null;
  email_verified?: boolean;
  /** "email", or the social providers used to sign up (e.g. "google"). */
  signup_method?: string;
  /** ISO time an admin last sent an onboarding reminder. */
  last_reminded_at?: string | null;
  terms_accepted_at: string | null;
  joined_at: string;
  created_at: string;
  tier: UserTier;
  plan?: UserPlan | null;
  company?: UserCompany | null;
}

export interface ToggleUserSuspendResponse {
  success: boolean;
  message: string;
  data: Pick<User, "id" | "is_suspended" | "status" | "suspended_at">;
}

export interface UserDetailCompany {
  id: number;
  name: string;
  company_name?: string;
  logo?: string | null;
  logo_url?: string | null;
  website?: string | null;
}

export interface UserDetailProfile {
  about?: string | null;
  country?: string | null;
  address?: string | null;
  postal_code?: string | null;
  state?: { id: number; name: string } | null;
  profession?: string[] | string | null;
  interests?: string[] | null;
  highest_degree?: string | null;
  study_category?: string | null;
  field_study?: string | null;
  institution?: string | null;
  graduation_year?: string | number | null;
  skills?: { id: number; name: string }[];
  current_position?: UserDetailCompany | null;
  current_institute?: UserDetailCompany | null;
}

export interface UserDetailExperience {
  id: number;
  company_name?: string | null;
  company_logo_url?: string | null;
  title?: string | null;
  employment_type?: string | null;
  formatted_period?: string | null;
  formatted_location?: string | null;
  description?: string | null;
  is_current?: boolean;
}

export interface UserDetailEducation {
  id: number;
  institution_name?: string | null;
  institution_logo_url?: string | null;
  degree?: string | null;
  field_study?: string | null;
  formatted_period?: string | null;
  description?: string | null;
}

export interface UserDetailPost {
  id: number;
  description?: string | null;
  /** Plain-text preview of the rich-text caption. */
  excerpt?: string | null;
  is_hidden?: boolean;
  created_at?: string | null;
  created_at_formatted?: string | null;
  total_like?: number;
  total_comment?: number;
  media?: { id: number; url: string; type: string }[];
}

export interface UserDetailComment {
  id: number;
  post_id?: number;
  comment?: string | null;
  created_at?: string | null;
  created_at_formatted?: string | null;
  post?: { id: number; description_snippet: string; is_hidden?: boolean } | null;
}

export interface PendingEmailChange {
  new_email: string;
  requested_at: string | null;
  expires_at: string;
}

export interface AdminUserDetails extends User {
  about?: string | null;
  cover_image_url?: string | null;
  email_verified_at?: string | null;
  /** Why the account was suspended (shown to the member by email and at sign-in). */
  suspension_reason?: string | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
  /** True once a closed account has been anonymised after its grace period. */
  is_purged?: boolean;
  is_admin?: boolean;
  /** False for accounts that only ever signed in with Google. */
  has_password?: boolean;
  /** An admin-started email change still waiting for the new address to confirm. */
  pending_email_change?: PendingEmailChange | null;
  last_login?: {
    at: string | null;
    at_human: string | null;
    device: string | null;
    browser: string | null;
    location: string | null;
    ip_address: string | null;
  } | null;
  active_sessions?: number;
  moderation?: {
    reports_against: number;
    open_reports_against: number;
    hidden_posts: number;
  };
  security?: {
    has_password: boolean;
    two_factor_enabled: boolean;
    two_factor_enabled_at: string | null;
    recovery_email: string | null;
    recovery_email_verified: boolean;
    linked_accounts: string[];
    push_devices: number;
    billing_customer_id: string | null;
  };
  privacy?: {
    profile_visibility: string | null;
    activity_visibility: string | null;
    notify_jobs: boolean;
    notify_publications: boolean;
    notify_residency: boolean;
    notify_offers: boolean;
  } | null;
  job_preference?: Record<string, string | null> | null;
  deletion_request?: {
    reason: string | null;
    requested_at: string | null;
    permanent_delete_at: string | null;
  } | null;
  messaging?: {
    conversations: number;
    messages_sent: number;
    last_message_at: string | null;
  };
  counts?: Partial<Record<UserInsightCountKey, number>>;
  total_connections?: number;
  member_since?: string | null;
  current_company?: UserDetailCompany | null;
  graduated_institution?: UserDetailCompany | null;
  stats?: {
    posts_count?: number;
    comments_count?: number;
    connections_count?: number;
    followers_count?: number;
    following_count?: number;
  };
  activity?: {
    total_posts?: number;
    total_comments?: number;
    posts?: UserDetailPost[];
    comments?: UserDetailComment[];
  };
  profile?: UserDetailProfile | null;
  experiences?: UserDetailExperience[];
  educations?: UserDetailEducation[];
  subscription?: {
    id?: number;
    is_subscribed?: boolean;
    /** Given by an admin without payment. */
    is_complimentary?: boolean;
    grant_note?: string | null;
    plan_name?: string | null;
    plan_type?: string | null;
    billing_rate?: string | number | null;
    billing_cycle?: string | null;
    status?: string | null;
    current_period_start?: string | null;
    current_period_end?: string | null;
    cancel_at_period_end?: boolean;
    features?: string[];
  };
  industry?: {
    id: number;
    name: string;
    industry?: string | null;
    website?: string | null;
    address?: string | null;
    company_size?: string | null;
    tagline?: string | null;
    description?: string | null;
    logo?: string | null;
  } | null;
}

export interface AdminUserDetailsResponse {
  success: boolean;
  data: AdminUserDetails;
}

export type UserInsightSection =
  | "posts"
  | "comments"
  | "replies"
  | "connections"
  | "followers"
  | "following"
  | "blocks"
  | "groups"
  | "company_follows"
  | "reports_against"
  | "reports_filed"
  | "logins"
  | "security_events"
  | "subscriptions"
  | "transactions"
  | "boosts"
  | "jobs"
  | "job_applications"
  | "products"
  | "publications";

export type UserInsightCountKey =
  | Exclude<UserInsightSection, "connections" | "blocks">
  | "connections"
  | "likes_given"
  | "pending_sent"
  | "pending_received"
  | "blocked_by_user"
  | "blocked_this_user"
  | "open_reports_against";

/** A person referenced from an insight row (connection, follower, reporter…). */
export interface InsightPerson {
  id: number;
  name: string;
  username: string | null;
  email: string | null;
  profile_image_url: string | null;
  is_suspended: boolean;
  is_deleted: boolean;
}

export interface GetUserInsightsParams {
  userId: number | string;
  section: UserInsightSection;
  page?: number;
  per_page?: number;
  status?: "accepted" | "pending_sent" | "pending_received";
  direction?: "by_user" | "of_user";
  /** Reports only: open = pending / reviewed, closed = resolved / dismissed. */
  state?: "all" | "open" | "closed";
}

export interface UserInsightsResponse {
  success: boolean;
  section: UserInsightSection;
  // Row shape depends on the section; each renderer reads the fields it needs.
  data: Record<string, any>[];
  pagination: Pagination;
}

export interface UserManagementSummary {
  total_users: number;
  basic_users: number;
  premium_users: number;
  pro_industry_users: number;
  active_users: number;
  suspended_users: number;
  pending_leaves: number;
  deletion_pending_users?: number;
  incomplete_users?: number;
  new_this_month?: number;
}

export interface GetUsersResponse {
  success: boolean;
  tier?: string;
  total_users?: number;
  summary?: UserManagementSummary;
  data: User[];
  pagination: Pagination;
}

export interface GetUserOverviewResponse {
  success: boolean;
  summary: UserManagementSummary;
  recent_users: User[];
}

export interface GetUsersParams {
  query?: {
    type?: UserTier;
    search?: string;
    status?: UserStatus;
    sort?: UserSort;
    page?: number;
    per_page?: number;
    [key: string]: unknown;
  };
}

export interface LeaveRequest {
  sl_no?: number;
  /** The request log id, or "user-{id}" for an account closed without one. */
  id: number | string;
  user_id: number;
  full_name: string;
  email: string;
  reason: string | null;
  request_date: string;
  permanently_delete: string | null;
  remaining_days: string | null;
  /** Days until permanent deletion; negative once the date has passed. */
  days_left?: number | null;
  requested_at_iso?: string | null;
  permanent_delete_at_iso?: string | null;
}

export type LeaveRequestSort = "soonest" | "newest" | "oldest";

export interface GetLeaveRequestsResponse {
  success: boolean;
  total_request?: number;
  /** Accounts past their deletion date, across all pages. */
  overdue_count?: number;
  data: LeaveRequest[];
  pagination: Pagination;
}

export interface GetLeaveRequestsParams {
  query?: {
    page?: number;
    per_page?: number;
    search?: string;
    sort?: LeaveRequestSort;
    [key: string]: unknown;
  };
}


// ---- Content held by the platform after its owner's account was deleted ----
export type PlatformContentType = "group" | "company" | "publication";

export interface PlatformContentItem {
  id: number;
  type: PlatformContentType;
  name: string;
  slug?: string | null;
  image?: string | null;
  subtitle?: string | null;
  status?: string | null;
  members_count?: number;
  is_suspended?: boolean;
  previous_owner: { id: number | null; name: string | null; email: string | null } | null;
  handed_over_at: string | null;
  created_at: string | null;
}

export interface GetPlatformContentResponse {
  success: boolean;
  type: PlatformContentType;
  counts: Record<PlatformContentType, number>;
  data: PlatformContentItem[];
  pagination: Pagination;
}

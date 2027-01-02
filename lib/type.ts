import { StaticImageData } from "next/image";

export type Testimonial = {
  id: string;
  review: string;
  rating: number;
  imgUrl: StaticImageData;
  reviewer: {
    name: string;
    occupation: string;
    location: string;
    avatarUrl: any;
  };
};

export type OurImpactType = {
  id: string;
  title: string;
  description: string;
  Icon: any;
  value: string;
  uniqueKey: string;
  bgColor: string;
  IconBgColor: string;
};

export interface UserProfileType {
  id: number;
  name: string;
  first_name: string;
  last_name: string;
  title: string | null;
  has_verified_badge?: boolean;
  profile_image: string | null;
  profile_image_url: string | null;
  subscription: {
    plan_name: string;
    status: string;
    will_renew: boolean;
    is_subscribed: boolean;
    features: string[];
  };
  cover_image: string | null;
  username: string;
  user: any;
  cover_image_url: string | null;
}

export interface ConnectionRequestType {
  id: number;
  status: "pending" | "accepted" | "ignored" | "declined";
  status_label: string;
  action_label: string;
  is_incoming: boolean;
  is_outgoing: boolean;
  is_connectable: boolean;
  is_following_back: boolean;
  is_followed_back: boolean;
  can_accept: boolean;
  can_ignore: boolean;
  connected_since: string | null;
  sent_since?: string | null;
  user: UserProfileType;
  mutual_connections_count: number;
  mutual_connections: any[];
  message: string;
  direction: "incoming" | "outgoing";
  requested_at: string;
  responded_at: string | null;
}

export type EmpOpportunityType = {
  id: string;
  title: string;
  location: string;
  company: string;
  type: "Full Time" | "Part Time" | "Internship" | "Contract";
  mode: "Remote" | "On-site" | "Hybrid";
  salaryRange: string;
  postedTime: string;
};

export type USAMapType = {
  id: number;
  name: string;
  code: string;
  slug: string;
  total_resources: number;
};

export type InstitutionType =
  | "university_hospital"
  | "state_institution"
  | "residency_program";

export type HospitalType = {
  id: number;
  state_id: number;
  name: string;
  location: string;
  type: InstitutionType;
  university_id: number | null;
  created_at: string;
  updated_at: string;
};

export interface GroupMembershipPivotType {
  user_id: number;
  group_id: number;
  role: "admin" | "member" | "moderator";
  created_at: string;
  updated_at: string;
}

export interface GroupDetailType {
  id: number;
  name: string;
  description: string;
  logo: string;
  cover_photo: string;
  total_member: number;
  industry: string[];
  location: string;
  rules: string;
  creator_id: number;
  type: "public" | "private";
  discoverability: "listed" | "unlisted";
  allow_member_invites: boolean;
  require_post_approval: boolean;
  created_at: string;
  updated_at: string;
  members_count: number;
  logo_url: string;
  cover_photo_url: string;

  // Relations
  creator: UserProfileType;
  pivot?: GroupMembershipPivotType;
}

export interface Institution {
  id: number;
  name: string;
}

export interface EducationType {
  id: number;
  user_id: number;
  institution_id: number;
  is_own_profile: boolean;
  degree: string;
  field_study: string;
  start_month: string;
  start_year: string;
  end_month: string | null;
  end_year: string | null;
  grade: string | null;
  description: string | null;
  activities: string | null;
  is_current: boolean;
  skills_id: number[];
  created_at: string;
  updated_at: string;
  skills_data: any[];
  status: "Complete" | "Ongoing" | "Incomplete";
  institution: Institution;
}

export interface PostMediaType {
  id: number;
  post_id: number;
  file_path: string;
  type: "image" | "video";
  order: number;
  created_at: string;
  updated_at: string;
  url: string;
}

export interface PostFeedType {
  id: number;
  user: UserProfileType;
  description: string;
  relationship_status: "connected" | "not_connected" | "pending" | "declined";
  visibility: "public" | "groups" | "connections" | "followers" | "private";
  who_can_comment: "anyone" | "connections" | "no_one";
  total_like: number;
  liked_by_me: boolean;
  saved_by_me?: boolean;
  total_comment: number;
  is_connected: boolean;
  media: PostMediaType[];
  group: any;
  industry: {
    id: number;
    name: string;
    logo?: string | null;
    tagline?: string | null;
    is_following?: boolean;
    slug?: string | null;
    has_verified_badge?: boolean;
  };

  created_at: string;
  can_edit: boolean;
  can_delete: boolean;
}

export interface IndustryItemType {
  id: number;
  category_id: number;
  title: string;
  product_name: string;
  network_type: string;
  industry_type: string;
  product_id: string | number;
  tag: string | null;
  sub_title: string;
  description: string;
  industry: {
    id: number;
    name: string;
    slug: string;
    logo: string | null;
    is_own_industry: boolean;
  };
  image: string;
  is_liked: boolean;
  views_count: number;
  unique_views_count?: number;
  likes_count: number;
  extra_tag: string | null;
  pub_date: string;
  moa: string;
  indication: string;
  image_url: string;
  link: string;
}

export interface PublicationDataType {
  id: number;
  publication_id: string;
  network_type: "psychology" | "neuroscience" | string;
  publication_type:
    | "academic_peer_reviewed_journals"
    | "case_studies_clinical_publications"
    | "government_institutional_reports"
    | "popular_news_magazines_tertiary_overviews"
    | "student_research_papers"
    | "professional"
    | "university"
    | "freelance"
    | "other"
    | string;
  publication_type_label?: string;
  publication_focus?: string | null;
  publication_focuses?: string[];
  title: string;
  slug: string;
  authors: string[];
  abstract: string;
  short_abstract: string;
  website_url: string | null;
  attachment_url: string | null;
  file_extension?: string | null;
  creator_id?: number | null;
  industry_id?: number | null;
  user?: {
    id?: number;
    username?: string | null;
    name: string;
    image?: string | null;
  } | null;
  creator?: {
    id: number;
    name: string;
    username: string;
    profile_image: string | null;
  };
  industry?: {
    id?: number;
    slug?: string | null;
    name: string;
    logo?: string | null;
    image?: string | null;
  } | null;
  views_count: number;
  unique_views_count?: number;
  likes_count: number;
  impressions_count?: number;
  clicks_count?: number;
  is_liked: boolean;
  is_boosted?: boolean;
  is_sponsored?: boolean;
  is_new_release?: boolean;
  badge?: string | null;
  new_release_expires_at?: string | null;
  boost_status?: string;
  boost_days_left?: number | null;
  boost_remaining_text?: string | null;
  ad_campaign_id?: number | null;
  campaign?: {
    id: number;
    status: string;
    total_impressions: number;
    total_clicks: number;
    amount_paid: number;
    starts_at?: string | null;
    ends_at?: string | null;
  } | null;
  status: string;
  status_label?: string;
  created_at: string;
  updated_at: string;
}

export interface IndustryCategoryType {
  id: number;
  section_id: number;
  category_name: string;
  industry_item: IndustryItemType[];
}

export interface IndustryDataType {
  id: number;
  network_type: string;
  industry_type: string;
  name: string;
  created_at: string; // ISO Date String
  updated_at: string; // ISO Date String
  industry_category: IndustryCategoryType[];
}

export interface JobDetails {
  job_id: string;
  job_title: string;
  position: string;
  job_description: string;
  work_mode: string;
  employment_type: string;
  network_type: string;
  level: string;
  experience: string;
  employment_offering: string;
  email: string;
  phone_number: string;
  website: string;
  salary_min: string;
  salary_max: string;
  salary_type: string;
  is_applied: boolean;
  is_saved?: boolean;
  tags: string[];
  status: string;
  applications_count: number;
  state?: { name: string } | null;
  city?: { name: string } | null;
  industry?: {
    id: number;
    name: string;
    logo?: string | null;
    slug?: string | null;
    is_own_industry?: boolean;
  } | null;
  industry_name?: string;
  announcement_start_date: string;
  announcement_end_date: string;
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
}

export interface ApplicantItemType {
  id: number | string;
  job_id: string;
  application_id: string;
  applicant_name: string;
  email: string;
  avatar: string | null;
  position: string;
  applied_on: string;
  network: string;
  status: string;
  applicant_id?: number | string | null;
  applicant_username?: string | null;
  has_verified_badge?: boolean;
}

export interface StatusCountsType {
  all?: number;
  pending?: number;
  reviewing?: number;
  shortlisted?: number;
  interviewed?: number;
  offered?: number;
  hired?: number;
  rejected?: number;
}

export interface JobApplicationDetailsType {
  id: number | string;
  application_id: string;
  application_type?: string;
  full_name: string;
  email: string;
  phone_number: string;
  experiences?: string;
  current_position?: string;
  expected_salary?: string;
  location?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  cover_letter?: string;
  about_yourself?: string;
  skills?: string[];
  resume_url?: string;
  /** Every file sent with the application (the first is the CV). */
  attachments?: {
    id: number | null;
    name: string;
    size: number | null;
    url: string | null;
  }[];
  status: string;
  applied_at?: string;
  updated_at?: string;
  navigation?: {
    status?: string;
    prev_id?: string | number | null;
    next_id?: string | number | null;
    position_label?: string;
    has_previous?: boolean;
    has_next?: boolean;
    current_pos?: number | string;
    total_count?: number | string;
  };
  applicant?: {
    id?: number | string;
    name?: string;
    username?: string;
    email?: string;
    profile_image?: string | null;
    has_verified_badge?: boolean;
  };
  job?: {
    id?: number | string;
    job_id?: string;
    job_title?: string;
    position?: string;
    work_mode?: string;
    employment_offering?: string;
    experience?: string;
    industry?: {
      id?: number | string;
      name?: string;
      slug?: string;
    };
  };
}

export interface JobPositionFormData {
  job_title: string;
  position: string;
  network_type: string;
  category?: string;
  employment_offering: string;
  work_mode: string;
  employment_type: string;
  level: string;
  experience: string;
  state_id: string;
  city_id: string;
  email: string;
  phone_number: string;
  salary_min: string;
  salary_max: string;
  salary_type: string;
  website?: string;
  job_description: string;
  start_date?: Date;
  end_date?: Date;
  tags?: string;
  information_confirmed: boolean;
}

export interface CompanyType {
  id: number;
  name: string;
  slug: string;
  logo: string;
  is_own_industry: boolean;
  website: string;
}

export interface userJobType {
  id: number;
  job_id: string;
  job_title: string;
  slug: string;
  position: string;
  work_mode: string;
  employment_type: string;
  location: string;
  applications_count: number;
  created_at_human: string;
  is_saved: boolean;
  is_liked: boolean;
  status: string;
  is_applied: boolean;
  application_status: string | null;

  network_type: string;
  employment_offering: string;
  category: string;
  sub_category: string | null;
  salary_type: string;
  salary_min: string;
  salary_max: string;
  state_id: number;
  city_id: number;
  match_score?: number;
  matched_criteria?: string[];
  industry: CompanyType;
}

export interface PostBaccalaureateCategoryType {
  id: number;
  name: string;
  sort_order: number;
  is_active: boolean;
  programs_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PostBaccalaureateProgramType {
  id: number;
  state_id: number;
  program_name: string;
  /** What the program is, e.g. "MS in Biomedical Sciences"; shown under the institution. */
  program_details?: string | null;
  location: string | null;
  phone: string | null;
  website: string | null;
  latitude: string | null;
  longitude: string | null;
  map_pin: {
    latitude: string;
    longitude: string;
  } | null;
  state?: string | null;
  state_name?: string | null;
  state_code?: string | null;
  categories: PostBaccalaureateCategoryType[];
  degree_recognitions: string[];
  created_at?: string;
  updated_at?: string;
}

// Who viewed your profile (GET /profile-viewers)
export interface ProfileViewerType {
  // Unique per row: visible viewers are listed once, each private visit separately
  key: string;
  is_anonymous: boolean;
  mode: "full" | "semi_private" | "private";
  // id, username and photo are only sent for viewers who show their name
  id?: number;
  username?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  title?: string | null;
  profile_image_url?: string | null;
  has_verified_badge?: boolean;
  is_connected?: boolean;
  viewed_at?: string | null;
}

export interface ProfileViewersWeek {
  week_start: string;
  week_end: string;
  viewers: number;
}

/** One bar of the viewers chart: a day (start = end) or a Monday–Sunday week. */
export interface ProfileViewersTrendPoint {
  start: string;
  end: string;
  viewers: number;
}

export interface ProfileViewersResponse {
  success: boolean;
  data: {
    period_days: number;
    /** The periods (days) this member can choose: [7] without a plan, else 7/30/90. */
    period_options?: number[];
    total_viewers: number;
    /** The member's plan includes profile insights, so names are sent (in any viewing mode). */
    can_view_viewers: boolean;
    viewing_mode: "full" | "semi_private" | "private";
    /** Viewers per day (7 / 30 days) or per week (90 days); page 1 only. */
    trend?: { unit: "day" | "week"; points: ProfileViewersTrendPoint[] } | null;
    /** Viewers per week over the period, oldest first; sent with page 1 only. */
    weekly_viewers?: ProfileViewersWeek[] | null;
    viewers: ProfileViewerType[];
    page: number;
    per_page: number;
    has_more: boolean;
  };
}

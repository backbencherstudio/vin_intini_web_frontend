import baseApiSlice from "../../baseApi";

export type DashboardRangeKey = "7d" | "30d" | "90d" | "12m";

export interface DashboardRange {
  key: DashboardRangeKey;
  label: string;
  bucket: "day" | "week" | "month";
  from: string;
  to: string;
  previous_from: string;
  previous_to: string;
  timezone: string;
}

export interface AttentionItem {
  key: string;
  label: string;
  count: number;
  detail: string;
  tone: "critical" | "warning" | "info";
  link: string;
}

/** change_pct is null when the previous range had nothing to compare with. */
export interface TrendKpi {
  value: number;
  previous: number;
  change_pct: number | null;
}

export interface DashboardKpis {
  revenue: TrendKpi & { series: number[] };
  mrr: { value: number; paying_subscriptions: number };
  new_members: TrendKpi & { series: number[] };
  active_members: TrendKpi & { share_pct: number };
  paid_members: { value: number; total_members: number; share_pct: number };
}

export interface RevenuePoint {
  label: string;
  start: string;
  end: string;
  subscriptions: number;
  ads: number;
}

export interface MemberPoint {
  label: string;
  start: string;
  end: string;
  new_members: number;
  total_members: number;
}

export interface MembershipMix {
  total: number;
  basic: number;
  premium: number;
  industry: number;
  complimentary: number;
  suspended: number;
}

export interface SubscriptionHealth {
  active: number;
  renewing: number;
  canceling: number;
  past_due: number;
  complimentary: number;
  started: number;
  ended: number;
  refunded: number;
}

export interface ContentStat {
  key: string;
  label: string;
  live: number;
  added: number;
  link: string;
}

export interface DashboardPerson {
  id: number;
  name: string;
  avatar: string | null;
}

export interface RecentPayment {
  id: number;
  member: DashboardPerson | null;
  kind: "subscription" | "ad";
  description: string;
  amount: number;
  refunded_amount: number;
  currency: string;
  status: string;
  paid_at: string | null;
}

export interface ActivityEvent {
  id: string;
  type:
    | "member_joined"
    | "subscription_paid"
    | "ad_purchased"
    | "report_filed"
    | "publication_added"
    | "job_posted"
    | "contact_message";
  title: string;
  detail: string;
  person: DashboardPerson | null;
  at: string;
  link: string;
}

export interface AdminDashboardData {
  range: DashboardRange;
  generated_at: string;
  currency: string;
  attention: AttentionItem[];
  kpis: DashboardKpis;
  revenue_trend: RevenuePoint[];
  member_trend: MemberPoint[];
  membership: MembershipMix;
  subscriptions: SubscriptionHealth;
  content: ContentStat[];
  recent_payments: RecentPayment[];
  activity: ActivityEvent[];
}

export interface AdminDashboardResponse {
  success: boolean;
  data: AdminDashboardData;
}

export const adminDashboardApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminDashboard: builder.query<AdminDashboardResponse, { range: DashboardRangeKey }>({
      query: ({ range }) => ({ url: "/admin/dashboard", params: { range } }),
      providesTags: ["adminDashboard"],
    }),
  }),
});

export const { useGetAdminDashboardQuery } = adminDashboardApi;
export default adminDashboardApi;

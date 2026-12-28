"use client";

import { useGetJobOverviewQuery } from "@/feature/slice/jobs/analyticSlice";
import { useGetRecruiterDashboardDataQuery } from "@/feature/slice/jobs/jobSlice";
import { Briefcase, Eye, type LucideIcon, TrendingDown, TrendingUp, Users, Zap } from "lucide-react";

type Growth = { text?: string; positive?: boolean } | null;

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  growth,
  hint,
  loading,
}: {
  label: string;
  value?: number;
  icon: LucideIcon;
  tone: string;
  growth?: Growth;
  hint?: string;
  loading: boolean;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-grayColor1 uppercase">{label}</p>
          {loading ? (
            <div className="mt-2 h-8 w-16 animate-pulse rounded-md bg-gray-100" />
          ) : (
            <p className="mt-1.5 text-2xl font-bold text-headerColor tabular-nums sm:text-[28px]">
              {(value ?? 0).toLocaleString()}
            </p>
          )}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-3 min-h-[18px] text-xs">
        {!loading && growth?.text ? (
          <span
            className={`inline-flex items-center gap-1 font-medium ${growth.positive ? "text-emerald-600" : "text-red-500"}`}
          >
            {growth.positive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {growth.text}
          </span>
        ) : (
          !loading && hint && <span className="text-grayColor1">{hint}</span>
        )}
      </div>
    </div>
  );
}

/** Headline numbers above the company's job list. */
export default function JobListStats() {
  const { data: dashboard, isLoading: dashboardLoading } = useGetRecruiterDashboardDataQuery({});
  const { data: overview, isLoading: overviewLoading } = useGetJobOverviewQuery({});

  const cards = dashboard?.data?.cards;
  const overviewCards = overview?.data?.cards;
  const growthOf = (card?: { growth?: string; is_positive?: boolean }): Growth =>
    card?.growth ? { text: card.growth, positive: card.is_positive !== false } : null;

  const archived = cards?.total_archived_jobs?.total ?? 0;

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        label="Total jobs"
        value={cards?.total_job_posts?.total}
        icon={Briefcase}
        tone="bg-[#EEF2FF] text-[#4F46E5]"
        hint={archived > 0 ? `${archived} archived` : "All your job posts"}
        loading={dashboardLoading}
      />
      <StatCard
        label="Active positions"
        value={cards?.active_positions?.total}
        icon={Zap}
        tone="bg-primaryColor/10 text-primaryColor"
        growth={growthOf(cards?.active_positions)}
        loading={dashboardLoading}
      />
      <StatCard
        label="Total applicants"
        value={cards?.total_applicants?.total}
        icon={Users}
        tone="bg-[#ECFDF5] text-[#059669]"
        growth={growthOf(cards?.total_applicants)}
        loading={dashboardLoading}
      />
      <StatCard
        label="Job views"
        value={overviewCards?.job_views?.total}
        icon={Eye}
        tone="bg-[#FFF7ED] text-[#EA580C]"
        growth={growthOf(overviewCards?.job_views)}
        loading={overviewLoading}
      />
    </div>
  );
}

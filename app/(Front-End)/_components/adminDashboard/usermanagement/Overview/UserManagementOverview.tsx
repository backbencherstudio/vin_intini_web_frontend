"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { USERS_LIST_HREF, TierBadge, UserAvatar } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserIdentity";
import { UserStatusLabel } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/UsersDirectory";
import { useGetAdminAppealsQuery, useGetAdminUserReportsQuery } from "@/feature/slice/admin/reports/adminReportApi";
import { useGetUserManagementOverviewQuery } from "@/feature/slice/admin/user-management";
import { ArrowRight, Ban, Briefcase, ChevronRight, Crown, Flag, Trash2, User, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import RefreshButton from "@/app/(Front-End)/_components/adminDashboard/usermanagement/RefreshButton";

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

// Plan colours, the same ones the plan badges use across the admin panel.
const PLAN_STYLE = {
  basic: { bar: "bg-[#04A1B7]", chip: "bg-[#EDF8F6] text-[#04A1B7]", icon: User },
  premium: { bar: "bg-violet-500", chip: "bg-violet-50 text-violet-600", icon: Crown },
  pro_industry: { bar: "bg-amber-400", chip: "bg-amber-50 text-amber-600", icon: Briefcase },
} as const;

function StatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
  chip,
  failed = false,
}: {
  label: string;
  value: number | undefined;
  failed?: boolean;
  hint?: string;
  href: string;
  icon: React.ElementType;
  chip: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-lg border border-gray-200 bg-white p-4 shadow-2xs transition-all hover:border-[#04A1B7]/40 hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <p className="text-[14px] text-[#777980]">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${chip}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="py-2 text-[30px] font-semibold leading-[130%] tabular-nums text-headerColor">
        {value === undefined ? (
          failed ? (
            <span className="text-[#B6B6B6]">—</span>
          ) : (
            <span className="inline-block h-8 w-16 animate-pulse rounded bg-gray-100 align-middle" />
          )
        ) : (
          value.toLocaleString()
        )}
      </p>
      <div className="flex items-center justify-between">
        {hint ? <p className="text-[12px] text-[#777980]">{hint}</p> : <span />}
        <ChevronRight className="h-4 w-4 text-[#777980] transition-transform group-hover:translate-x-0.5 group-hover:text-[#04A1B7]" />
      </div>
    </Link>
  );
}

function AttentionRow({
  icon: Icon,
  label,
  count,
  href,
  action,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  count: number;
  href: string;
  action: string;
  tone: string;
}) {
  const quiet = count === 0;
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-[#EDF8F6]/60">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${quiet ? "bg-gray-100 text-gray-400" : tone}`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <p className={`min-w-0 flex-1 text-sm ${quiet ? "text-[#777980]" : "text-headerColor"}`}>
          <span className="font-semibold tabular-nums">{count.toLocaleString()}</span> {label}
        </p>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#04A1B7] group-hover:text-[#038A9D]">
          {action}
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </li>
  );
}

export default function UserManagementOverview() {
  const inspector = useAdminInspector();
  const { data, isLoading, isFetching, isError, refetch, fulfilledTimeStamp } = useGetUserManagementOverviewQuery();
  const summary = data?.summary;
  const total = summary?.total_users ?? 0;
  // Nothing loaded: show dashes and the error, never zeros that look like real numbers.
  const failed = isError && !data;
  const recentUsers = data?.recent_users ?? [];
  const {
    data: reports,
    isFetching: reportsFetching,
    refetch: refetchReports,
  } = useGetAdminUserReportsQuery({ status: "open", per_page: 1 });
  const {
    data: appeals,
    isFetching: appealsFetching,
    refetch: refetchAppeals,
  } = useGetAdminAppealsQuery({ status: "pending", per_page: 1 });
  const refreshing = isFetching || reportsFetching || appealsFetching;
  const refreshAll = () => {
    refetch();
    refetchReports();
    refetchAppeals();
  };
  const moderationCount = (reports?.summary?.open_reports ?? 0) + (appeals?.summary.pending ?? 0);

  const plans = [
    { key: "basic", label: "Basic", count: summary?.basic_users ?? 0 },
    { key: "premium", label: "Premium", count: summary?.premium_users ?? 0 },
    { key: "pro_industry", label: "Industry Pro", count: summary?.pro_industry_users ?? 0 },
  ] as const;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-headerColor">User overview</h1>
          <p className="mt-1 text-sm text-[#777980]">Who is on the platform, on which plan, and what needs a look.</p>
        </div>
        <div className="flex items-center gap-2">
          <RefreshButton onRefresh={refreshAll} refreshing={refreshing} label="Refresh overview" />
          <Link
            href={USERS_LIST_HREF}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#04A1B7] px-4 text-sm font-medium text-white transition hover:bg-[#038A9D]"
          >
            Open user directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>Could not load the overview.</span>
          <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={summary?.total_users}
          hint={summary ? `${(summary.new_this_month ?? 0).toLocaleString()} joined this month` : undefined}
          href={USERS_LIST_HREF}
          icon={Users}
          chip="bg-[#04A1B7] text-white"
          failed={failed}
        />
        {plans.map((plan) => (
          <StatCard
            key={plan.key}
            label={plan.label}
            value={summary ? plan.count : undefined}
            hint={summary ? `${percent(plan.count, total)}% of users` : undefined}
            href={`${USERS_LIST_HREF}?tier=${plan.key}`}
            icon={PLAN_STYLE[plan.key].icon}
            chip={PLAN_STYLE[plan.key].chip}
            failed={failed}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Plan mix */}
        <section className="flex flex-col rounded-lg border border-gray-200 bg-white p-5 shadow-2xs lg:col-span-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-headerColor">Plan mix</h2>
            <span className="text-xs text-[#777980]">{total.toLocaleString()} members</span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
            {summary && (
              <div key={fulfilledTimeStamp} className="animate-bar-grow flex h-full gap-0.5">
                {plans.map((plan) => (
                  <span
                    key={plan.key}
                    className={`animate-bar-grow h-full ${PLAN_STYLE[plan.key].bar}`}
                    style={{ width: `${percent(plan.count, total)}%`, animation: "none" }}
                  />
                ))}
              </div>
            )}
          </div>
          <ul className="mt-5 flex flex-1 flex-col justify-around gap-2">
            {plans.map((plan, index) => {
              const style = PLAN_STYLE[plan.key];
              const share = percent(plan.count, total);
              return (
                <li key={plan.key}>
                  <Link
                    href={`${USERS_LIST_HREF}?tier=${plan.key}`}
                    className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-[#EDF8F6]/60"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.chip}`}>
                      <style.icon className="h-4 w-4" />
                    </span>
                    <span className="w-28 shrink-0 text-sm font-medium text-headerColor">{plan.label}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      {summary && (
                        <span
                          key={fulfilledTimeStamp}
                          className={`animate-bar-grow block h-full rounded-full ${style.bar}`}
                          style={{ width: `${share}%`, animationDelay: `${150 + index * 120}ms` }}
                        />
                      )}
                    </span>
                    <span className="w-24 shrink-0 text-right text-sm tabular-nums text-[#777980]">
                      <span className="font-semibold text-headerColor">{plan.count.toLocaleString()}</span> · {share}%
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Needs attention */}
        <section className="rounded-lg border border-gray-200 bg-white shadow-2xs lg:col-span-2">
          <h2 className="border-b border-gray-100 px-5 py-4 text-base font-semibold text-headerColor">Needs attention</h2>
          {failed ? (
            <p className="px-5 py-8 text-center text-sm text-[#777980]">Not available until the overview loads.</p>
          ) : isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-9 animate-pulse rounded bg-gray-100" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              <AttentionRow
                icon={Ban}
                label="suspended accounts"
                count={summary?.suspended_users ?? 0}
                href={`${USERS_LIST_HREF}?status=suspended`}
                action="Review"
                tone="bg-[#FEECEE] text-[#EB3D4D]"
              />
              <AttentionRow
                icon={UserPlus}
                label="incomplete sign-ups"
                count={summary?.incomplete_users ?? 0}
                href={`${USERS_LIST_HREF}?status=incomplete`}
                action="Follow up"
                tone="bg-amber-50 text-amber-600"
              />
              <AttentionRow
                icon={Trash2}
                label="deletion requests"
                count={summary?.pending_leaves ?? 0}
                href="/dashboard/user-management/deletion-requests"
                action="View"
                tone="bg-[#FEECEE] text-[#EB3D4D]"
              />
              <AttentionRow
                icon={Flag}
                label="reports and appeals waiting"
                count={moderationCount}
                href="/dashboard/safety-reports"
                action="Open queue"
                tone="bg-[#EDF8F6] text-[#04A1B7]"
              />
            </ul>
          )}
        </section>
      </div>

      {/* Recent sign-ups */}
      <section className="rounded-lg border border-gray-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-base font-semibold text-headerColor">Recent sign-ups</h2>
          <Link
            href={USERS_LIST_HREF}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#04A1B7] hover:text-[#038A9D]"
          >
            View all
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        ) : failed ? (
          <p className="px-4 py-10 text-center text-sm text-[#777980]">Not available until the overview loads.</p>
        ) : recentUsers.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Users className="mx-auto h-7 w-7 text-gray-300" />
            <p className="mt-2 text-sm text-[#777980]">No members have signed up yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentUsers.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  onClick={() => inspector.openUser(user.id)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-[#EDF8F6]/60 cursor-pointer"
                >
                  <UserAvatar user={user} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-headerColor">{user.full_name}</p>
                    <p className="truncate text-xs text-[#777980]">{user.email}</p>
                  </div>
                  <span className="hidden w-28 sm:flex">
                    <TierBadge tier={user.tier} />
                  </span>
                  <span className="hidden w-24 sm:block">
                    <UserStatusLabel user={user} />
                  </span>
                  <span className="w-24 whitespace-nowrap text-right text-xs text-[#777980]">{user.joined_at}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import { AttentionStrip, DashboardHeader } from "@/app/(Front-End)/_components/adminDashboard/dashboard/DashboardHeader";
import { ContentPanel, MembershipPanel, SubscriptionPanel } from "@/app/(Front-End)/_components/adminDashboard/dashboard/BreakdownPanels";
import { ActivityPanel, RecentPaymentsPanel } from "@/app/(Front-End)/_components/adminDashboard/dashboard/Feeds";
import { KpiCards } from "@/app/(Front-End)/_components/adminDashboard/dashboard/KpiCards";
import { MemberGrowthChart, RevenueChart } from "@/app/(Front-End)/_components/adminDashboard/dashboard/TrendCharts";
import { type DashboardRangeKey, useGetAdminDashboardQuery } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";

export default function Page() {
  const [range, setRange] = useState<DashboardRangeKey>("30d");
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminDashboardQuery(
    { range },
    // Keep the numbers fresh while the dashboard is left open.
    { pollingInterval: 5 * 60_000, refetchOnFocus: true, refetchOnMountOrArgChange: 60 },
  );
  const { data: me } = useGetUserProfileQuery("user");

  const dashboard = data?.data;
  // While a new range loads, show the previous numbers faded rather than blanking the page.
  const stale = isFetching && !isLoading;
  const loading = isLoading || (isFetching && dashboard?.range.key !== range);
  const rangeLabel = dashboard?.range.label;
  const bucket = dashboard?.range.bucket ?? "day";
  const adminName = me?.user?.full_name || [me?.user?.first_name, me?.user?.last_name].filter(Boolean).join(" ") || undefined;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <DashboardHeader
        name={adminName}
        range={range}
        onRangeChange={setRange}
        generatedAt={dashboard?.generated_at}
        isFetching={isFetching}
        onRefresh={refetch}
      />

      {isError && !dashboard ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          The dashboard could not be loaded.{" "}
          <button type="button" onClick={refetch} className="font-semibold underline cursor-pointer">
            Try again
          </button>
        </div>
      ) : (
        <>
          <AttentionStrip items={dashboard?.attention} isLoading={isLoading} />

          <div className={`space-y-6 transition-opacity ${stale ? "opacity-60" : ""}`} aria-busy={isFetching}>
            <KpiCards kpis={dashboard?.kpis} rangeLabel={rangeLabel} isLoading={loading} />

            <div className="grid gap-6 xl:grid-cols-2">
              <RevenueChart points={dashboard?.revenue_trend} bucket={bucket} isLoading={loading} />
              <MemberGrowthChart points={dashboard?.member_trend} bucket={bucket} isLoading={loading} />
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              <MembershipPanel data={dashboard?.membership} isLoading={loading} />
              <SubscriptionPanel data={dashboard?.subscriptions} rangeLabel={rangeLabel} isLoading={loading} />
              <div className="md:col-span-2 xl:col-span-1">
                <ContentPanel items={dashboard?.content} rangeLabel={rangeLabel} isLoading={loading} />
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-5">
              <div className="flex flex-col xl:col-span-3 [&>section]:flex-1">
                <ActivityPanel events={dashboard?.activity} isLoading={loading} />
              </div>
              <div className="flex flex-col xl:col-span-2 [&>section]:flex-1">
                <RecentPaymentsPanel payments={dashboard?.recent_payments} isLoading={loading} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

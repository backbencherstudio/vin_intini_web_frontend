"use client";

import AnalyticsRangeToggle from "@/components/reusable/AnalyticsRangeToggle";
import { MultiUserIcon } from "@/public/svgIcons/Icons";
import Link from "next/link";
import ActivityFeedItemRow, { type ActivityFeedEntry } from "./ActivityFeedItem";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface GraphPoint {
  label: string;
  total_applicants?: number;
  job_views?: number;
  active_positions?: number;
}

interface ApplicantsChartData {
  active?: string;
  weekly?: GraphPoint[];
  monthly?: GraphPoint[];
}

type ActivityFeedItem = ActivityFeedEntry;

interface RecruiterApplicantOverviewProps {
  applicantsChart?: ApplicantsChartData;
  activityFeed?: ActivityFeedItem[];
  /** While the dashboard loads: a grey chart area and feed rows. */
  loading?: boolean;
}

function RecruiterApplicantOverview({
  applicantsChart,
  activityFeed = [],
  loading = false,
}: RecruiterApplicantOverviewProps) {
  const [chartRange, setChartRange] = useState<"weekly" | "monthly" >(
    "weekly",
  );

  useEffect(() => {
    if (
      applicantsChart?.active === "weekly" ||
      applicantsChart?.active === "monthly"
      
    ) {
      setChartRange(applicantsChart.active);
    }
  }, [applicantsChart?.active]);

  const chartData = useMemo(() => {
    const rangeData = applicantsChart?.[chartRange] || [];

    return rangeData.map((item) => ({
      name: item.label,
      applicants: item.total_applicants ?? 0,
    }));
  }, [applicantsChart, chartRange]);

  const hasApplicants = chartData.some((d) => d.applicants > 0);

  // Max value for Y-axis domain
  const chartMaxVal = useMemo(() => {
    const maxVal = Math.max(...chartData.map((d) => d.applicants), 4);
    return Math.ceil(maxVal * 1.2);
  }, [chartData]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Applicants Chart */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-borderColor/80 p-5 flex flex-col justify-between">
        {/* Chart Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base  font-semibold text-headerColor">
              Applicants Added
            </h3>
          </div>

          {/* Range Toggle Tabs */}
          <AnalyticsRangeToggle
            value={chartRange}
            onChange={(val) => setChartRange(val)}
          />
        </div>

        {/* Line Chart */}
        <div className="relative h-68 w-full mt-2">
          {loading && (
            <div className="absolute inset-0 z-20 animate-pulse rounded-xl bg-slate-100" />
          )}
          {!loading && !hasApplicants && (
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-semibold text-headerColor">
                No applications {chartRange === "weekly" ? "this week" : "this year"} yet
              </p>
              <p className="mt-1 text-xs text-grayColor1">New applications will show up here.</p>
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 15, right: 15, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="applicantsGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#009DA0" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#009DA0" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#F3F4F6"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={[0, chartMaxVal]}
                allowDecimals={false}
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-blackColor text-white px-3.5 py-2 rounded-md shadow-xl text-xs font-medium space-y-0.5">
                        <p className="font-bold text-sm flex items-center gap-1">
                          <MultiUserIcon className="w-4 h-4" />{" "}
                          {payload[0].value} 
                        </p>
                        <p className="text-gray-300 text-[11px] flex items-center gap-1">
                        Applicant
                          {Number(payload[0].value) !== 1 ? "s" : ""}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="applicants"
                stroke="#009DA0"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#applicantsGradient)"
                dot={{
                  r: 3,
                  fill: "#009DA0",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: "#009DA0",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-borderColor/80 p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base sm:text-lg font-semibold text-headerColor">
              Activity Feed
            </h3>
            <Link
              href="/mu/recruiter-dashboard/activity-feed"
              className="text-sm font-medium text-grayColor1 hover:text-primaryColor transition-colors"
            >
              View All
            </Link>
          </div>

          <div className="  ">
            {loading ? (
              <div className="space-y-5 pt-1">
                {[0, 1, 2].map((k) => (
                  <div key={k} className="flex gap-3">
                    <span className="mt-1 block h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-slate-200/70" />
                    <div className="w-full space-y-2">
                      <span className="block h-3.5 w-3/5 animate-pulse rounded bg-slate-200/70" />
                      <span className="block h-3 w-full animate-pulse rounded bg-slate-200/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activityFeed.length > 0 ? (
              activityFeed.map((item) => <ActivityFeedItemRow key={item.id} item={item} />)
            ) : (
              <div className="py-8 text-center text-xs text-grayColor1">
                No recent activities recorded.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RecruiterApplicantOverview;

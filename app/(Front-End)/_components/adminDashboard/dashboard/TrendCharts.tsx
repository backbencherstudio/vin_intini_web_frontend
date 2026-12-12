"use client";

import type { MemberPoint, RevenuePoint } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { BarChart3, Table2 } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  EmptyState,
  Panel,
  SERIES,
  Skeleton,
  TooltipCard,
  formatCount,
  formatHeadlineMoney,
  formatMoney,
  formatMoneyAxis,
} from "./ui";

type Bucket = "day" | "week" | "month";

/** "Dec 4", "Week of Dec 4" or "Dec 2026", for tooltips and the table. */
const bucketTitle = (label: string, bucket: Bucket) => (bucket === "week" ? `Week of ${label}` : label);

/** Fewer tick labels on long ranges so they never collide. */
const tickInterval = (points: number) => (points > 16 ? Math.ceil(points / 8) - 1 : 0);

const AXIS = { fontSize: 11, fill: "#6B7280" };

function ViewToggle({ table, onChange }: { table: boolean; onChange: (table: boolean) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-gray-200 p-0.5" role="group" aria-label="Show as">
      {[
        { value: false, label: "Chart", Icon: BarChart3 },
        { value: true, label: "Table", Icon: Table2 },
      ].map(({ value, label, Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={table === value}
          onClick={() => onChange(value)}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors duration-200 cursor-pointer ${
            table === value ? "bg-[#04A1B7] text-white shadow-sm" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
          }`}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      <span className="text-xs text-gray-600">{label}</span>
      <span className="text-xs font-semibold tabular-nums text-gray-900">{value}</span>
    </div>
  );
}

function ChartSkeleton() {
  return <Skeleton className="h-[280px] w-full" />;
}

export function RevenueChart({ points, bucket, isLoading }: { points?: RevenuePoint[]; bucket: Bucket; isLoading: boolean }) {
  const [table, setTable] = useState(false);
  const subscriptions = points?.reduce((sum, point) => sum + point.subscriptions, 0) ?? 0;
  const ads = points?.reduce((sum, point) => sum + point.ads, 0) ?? 0;
  const total = subscriptions + ads;

  return (
    <Panel
      title="Revenue"
      subtitle="Net of refunds, by when it was paid"
      action={<ViewToggle table={table} onChange={setTable} />}
    >
      {isLoading && !points ? (
        <ChartSkeleton />
      ) : !points?.length ? (
        <EmptyState>No revenue data.</EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <p className="text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">{formatHeadlineMoney(total)}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <LegendItem color={SERIES.teal} label="Subscriptions" value={formatMoney(subscriptions)} />
              <LegendItem color={SERIES.orange} label="Ads" value={formatMoney(ads)} />
            </div>
          </div>
          {table ? (
            <DataTable
              headers={["Period", "Subscriptions", "Ads", "Total"]}
              rows={points
                .filter((point) => point.subscriptions || point.ads)
                .map((point) => [
                  bucketTitle(point.label, bucket),
                  formatMoney(point.subscriptions),
                  formatMoney(point.ads),
                  formatMoney(point.subscriptions + point.ads),
                ])}
              empty="No payments in this range."
            />
          ) : total === 0 ? (
            <EmptyState>No payments in this range.</EmptyState>
          ) : (
            <div className="h-[260px] animate-in fade-in duration-300">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
                  <CartesianGrid vertical={false} stroke="#F1F2F4" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} interval={tickInterval(points.length)} dy={6} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={AXIS}
                    width={52}
                    tickFormatter={formatMoneyAxis}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(4,161,183,0.06)" }}
                    content={({ active, payload }) => {
                      const point = active ? (payload?.[0]?.payload as RevenuePoint | undefined) : undefined;
                      if (!point) return null;
                      return (
                        <TooltipCard
                          title={bucketTitle(point.label, bucket)}
                          rows={[
                            { label: "Subscriptions", value: formatMoney(point.subscriptions), color: SERIES.teal },
                            { label: "Ads", value: formatMoney(point.ads), color: SERIES.orange },
                            { label: "Total", value: formatMoney(point.subscriptions + point.ads), strong: true },
                          ]}
                        />
                      );
                    }}
                  />
                  {/* Stacked with a 2px white seam between the two sources. */}
                  <Bar dataKey="subscriptions" stackId="revenue" fill={SERIES.teal} stroke="#fff" strokeWidth={1} maxBarSize={36} isAnimationActive animationDuration={700} animationEasing="ease-out" />
                  <Bar
                    dataKey="ads"
                    stackId="revenue"
                    fill={SERIES.orange}
                    stroke="#fff"
                    strokeWidth={1}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive animationDuration={700} animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

export function MemberGrowthChart({ points, bucket, isLoading }: { points?: MemberPoint[]; bucket: Bucket; isLoading: boolean }) {
  const [table, setTable] = useState(false);
  const joined = points?.reduce((sum, point) => sum + point.new_members, 0) ?? 0;
  const totalNow = points?.length ? points[points.length - 1].total_members : 0;

  return (
    <Panel title="Member growth" subtitle="Members who finished signing up" action={<ViewToggle table={table} onChange={setTable} />}>
      {isLoading && !points ? (
        <ChartSkeleton />
      ) : !points?.length ? (
        <EmptyState>No member data.</EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <p className="text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
              +{formatCount(joined)}
              <span className="ml-1.5 text-sm font-medium text-gray-500">joined</span>
            </p>
            <p className="text-xs text-gray-500">
              <span className="font-semibold text-gray-900 tabular-nums">{formatCount(totalNow)}</span> members in total
            </p>
          </div>
          {table ? (
            <DataTable
              headers={["Period", "Joined", "Members at end"]}
              rows={points.map((point) => [bucketTitle(point.label, bucket), formatCount(point.new_members), formatCount(point.total_members)])}
              empty="No members yet."
            />
          ) : joined === 0 ? (
            <EmptyState>Nobody joined in this range.</EmptyState>
          ) : (
            <div className="h-[260px] animate-in fade-in duration-300">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
                  <CartesianGrid vertical={false} stroke="#F1F2F4" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} interval={tickInterval(points.length)} dy={6} />
                  <YAxis tickLine={false} axisLine={false} tick={AXIS} width={32} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(106,76,226,0.06)" }}
                    content={({ active, payload }) => {
                      const point = active ? (payload?.[0]?.payload as MemberPoint | undefined) : undefined;
                      if (!point) return null;
                      return (
                        <TooltipCard
                          title={bucketTitle(point.label, bucket)}
                          rows={[
                            { label: "Joined", value: formatCount(point.new_members), color: SERIES.violet, strong: true },
                            { label: "Members at end", value: formatCount(point.total_members) },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="new_members" fill={SERIES.violet} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive animationDuration={700} animationEasing="ease-out" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

function DataTable({ headers, rows, empty }: { headers: string[]; rows: string[][]; empty: string }) {
  if (!rows.length) return <EmptyState>{empty}</EmptyState>;
  return (
    <div className="max-h-[260px] overflow-auto rounded-lg border border-gray-100 animate-in fade-in slide-in-from-bottom-1 duration-300">
      {/* Alignment is set inline: the admin layout's table styles force every header to the left. */}
      <table className="w-full table-fixed text-xs">
        <thead className="sticky top-0 bg-gray-50 text-gray-500">
          <tr>
            {headers.map((header, i) => (
              <th
                key={header}
                scope="col"
                className="!px-3 !py-2 !text-xs font-medium"
                style={{ textAlign: i ? "right" : "left", width: i ? undefined : "34%" }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => (
            <tr key={row[0]} className="transition-colors hover:bg-gray-50/70">
              {row.map((cell, i) => (
                <td
                  key={i}
                  className={`!px-3 !py-2 !text-xs ${i ? "tabular-nums !text-gray-900" : "!text-gray-600"}`}
                  style={{ textAlign: i ? "right" : "left" }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

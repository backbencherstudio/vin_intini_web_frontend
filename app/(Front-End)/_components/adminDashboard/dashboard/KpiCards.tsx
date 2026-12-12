"use client";

import type { DashboardKpis } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { Activity, CreditCard, DollarSign, Repeat, UserPlus } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { Delta, SERIES, Skeleton, formatCount, formatHeadlineMoney } from "./ui";

/** A trend line with no axes: the shape of the range, not exact values (those are in the charts below). */
function Sparkline({ values }: { values: number[] }) {
  const gradientId = useId().replace(/:/g, "");
  if (values.length < 2 || values.every((value) => value === 0)) {
    return <div className="h-10" aria-hidden="true" />;
  }
  const data = values.map((value, index) => ({ index, value }));
  return (
    <div className="h-10" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES.teal} stopOpacity={0.22} />
              <stop offset="100%" stopColor={SERIES.teal} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={[0, "dataMax"]} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={SERIES.teal}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            isAnimationActive
            animationDuration={900}
            animationEasing="ease-out"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  foot,
  href,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  foot: React.ReactNode;
  href: string;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-[#04A1B7]/40 hover:shadow-md animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none motion-reduce:hover:translate-y-0"
    >
      <div className="flex items-center gap-2 text-gray-500">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#04A1B7]/10 text-[#038A9D]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-3 text-[26px] font-semibold leading-8 tracking-tight text-gray-900 tabular-nums">{value}</p>
      <div className="mt-1 flex min-h-5 flex-wrap items-center gap-1.5 text-xs text-gray-500">{foot}</div>
      <div className="mt-auto pt-2">{children ?? <div className="h-10" aria-hidden="true" />}</div>
    </Link>
  );
}

export function KpiCards({ kpis, rangeLabel, isLoading }: { kpis?: DashboardKpis; rangeLabel?: string; isLoading: boolean }) {
  if (isLoading && !kpis) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[164px] rounded-2xl" />
        ))}
      </div>
    );
  }
  if (!kpis) return null;

  const versus = <span>vs previous {rangeLabel?.replace(/^Last /, "") ?? "period"}</span>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <KpiCard
        icon={DollarSign}
        label="Revenue"
        value={formatHeadlineMoney(kpis.revenue.value)}
        foot={
          <>
            <Delta value={kpis.revenue.change_pct} />
            {kpis.revenue.change_pct !== null && versus}
          </>
        }
        href="/dashboard/transactions"
      >
        <Sparkline values={kpis.revenue.series} />
      </KpiCard>

      <KpiCard
        icon={Repeat}
        label="Monthly recurring revenue"
        value={formatHeadlineMoney(kpis.mrr.value)}
        foot={<span>{formatCount(kpis.mrr.paying_subscriptions)} paying subscriptions</span>}
        href="/dashboard/subscription/overview"
      />

      <KpiCard
        icon={UserPlus}
        label="New members"
        value={formatCount(kpis.new_members.value)}
        foot={
          <>
            <Delta value={kpis.new_members.change_pct} />
            {kpis.new_members.change_pct !== null && versus}
          </>
        }
        href="/dashboard/user-management/users"
      >
        <Sparkline values={kpis.new_members.series} />
      </KpiCard>

      <KpiCard
        icon={Activity}
        label="Active members"
        value={formatCount(kpis.active_members.value)}
        foot={
          <>
            <Delta value={kpis.active_members.change_pct} />
            <span>{kpis.active_members.share_pct}% signed in</span>
          </>
        }
        href="/dashboard/user-management/overview"
      >
        <Meter pct={kpis.active_members.share_pct} label="of members signed in during this range" />
      </KpiCard>

      <KpiCard
        icon={CreditCard}
        label="Paying members"
        value={formatCount(kpis.paid_members.value)}
        foot={
          <span>
            {kpis.paid_members.share_pct}% of {formatCount(kpis.paid_members.total_members)} members
          </span>
        }
        href="/dashboard/subscription/overview"
      >
        <Meter pct={kpis.paid_members.share_pct} label="of members on a paid plan" />
      </KpiCard>
    </div>
  );
}

function Meter({ pct, label }: { pct: number; label: string }) {
  const width = Math.max(0, Math.min(100, pct));
  return (
    <div className="flex h-10 flex-col justify-end">
      <div
        className="h-2 overflow-hidden rounded-full bg-gray-100"
        role="meter"
        aria-valuenow={width}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${width}% ${label}`}
      >
        <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${width}%`, backgroundColor: SERIES.teal }} />
      </div>
    </div>
  );
}

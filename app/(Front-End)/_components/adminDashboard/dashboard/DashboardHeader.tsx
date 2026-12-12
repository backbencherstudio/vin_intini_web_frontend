"use client";

import type { AttentionItem, DashboardRangeKey } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Flag, Inbox, RefreshCw, Scale, UserMinus, UserRoundPen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton, timeAgo } from "./ui";

export const RANGE_OPTIONS: { key: DashboardRangeKey; label: string }[] = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "12m", label: "12M" },
];

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

export function DashboardHeader({
  name,
  range,
  onRangeChange,
  generatedAt,
  isFetching,
  onRefresh,
}: {
  name?: string;
  range: DashboardRangeKey;
  onRangeChange: (range: DashboardRangeKey) => void;
  generatedAt?: string;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  // Re-render every minute so "Updated 3 min ago" stays true.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((tick) => tick + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{today}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">
          {greeting()}
          {name ? `, ${name.split(" ")[0]}` : ""}
        </h1>
        <p className="mt-1 text-sm text-gray-500">Here is how Mind Unite is doing, from live platform data.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden items-center gap-1 text-xs text-gray-500 sm:inline-flex">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {generatedAt ? `Updated ${timeAgo(generatedAt).toLowerCase()}` : "Loading…"}
        </span>
        <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 shadow-sm">
          {RANGE_OPTIONS.map((option) => {
            const selected = option.key === range;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onRangeChange(option.key)}
                className={`min-w-11 rounded-md px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selected ? "bg-[#04A1B7] text-white shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label="Refresh dashboard"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:bg-gray-50 hover:text-gray-900 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>
    </div>
  );
}

const ATTENTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  open_reports: Flag,
  appeals: Scale,
  past_due: AlertTriangle,
  deletion_requests: UserMinus,
  unread_messages: Inbox,
  incomplete_signups: UserRoundPen,
};

const TONE_STYLES: Record<AttentionItem["tone"], { icon: string; count: string; ring: string }> = {
  critical: { icon: "bg-red-50 text-red-600", count: "text-red-700", ring: "border-red-200 hover:border-red-300" },
  warning: { icon: "bg-amber-50 text-amber-600", count: "text-amber-700", ring: "border-amber-200 hover:border-amber-300" },
  info: { icon: "bg-[#04A1B7]/10 text-[#038A9D]", count: "text-gray-900", ring: "border-gray-200 hover:border-[#04A1B7]/40" },
};

/** Work queues to clear. Queues at zero fade back and say so; the rest stand out by urgency. */
export function AttentionStrip({ items, isLoading }: { items?: AttentionItem[]; isLoading: boolean }) {
  if (isLoading && !items) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[76px] rounded-xl" />
        ))}
      </div>
    );
  }
  if (!items?.length) return null;

  const waiting = items.filter((item) => item.count > 0).length;

  return (
    <section aria-labelledby="attention-heading">
      <div className="mb-2.5 flex items-center gap-2">
        <h2 id="attention-heading" className="text-sm font-semibold text-gray-900">
          Needs your attention
        </h2>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${waiting ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
          {waiting ? `${waiting} ${waiting === 1 ? "area needs" : "areas need"} action` : "All clear"}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {items.map((item) => {
          const Icon = ATTENTION_ICONS[item.key] ?? Flag;
          const active = item.count > 0;
          const tone = TONE_STYLES[item.tone];
          return (
            <Link
              key={item.key}
              href={item.link}
              className={`group flex items-center gap-3 rounded-xl border bg-white px-3.5 py-3 transition ${
                active ? `${tone.ring} shadow-sm` : "border-gray-200/80 hover:border-gray-300"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? tone.icon : "bg-gray-50 text-gray-400"}`}
              >
                {active ? <Icon className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-1.5">
                  <span className={`text-lg font-semibold tabular-nums leading-6 ${active ? tone.count : "text-gray-400"}`}>{item.count}</span>
                  <span className={`truncate text-xs font-medium ${active ? "text-gray-800" : "text-gray-500"}`}>{item.label}</span>
                </span>
                <span className="block truncate text-[11px] text-gray-500" title={item.detail}>
                  {active ? item.detail : "Nothing waiting"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-500" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

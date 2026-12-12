"use client";

import type { ContentStat, MembershipMix, SubscriptionHealth } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { ChevronRight, FileText, Gift, Megaphone, Newspaper, Package, Briefcase, Users } from "lucide-react";
import Link from "next/link";
import { Panel, PanelLink, SERIES, Skeleton, formatCount, formatMoney } from "./ui";

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

/** Who is on which plan: one segmented bar (part of a whole), with every segment named and counted below it. */
export function MembershipPanel({ data, isLoading }: { data?: MembershipMix; isLoading: boolean }) {
  const tiers = data
    ? [
        { key: "basic", label: "Basic", value: data.basic, color: SERIES.teal, href: "/dashboard/user-management/users?tier=basic" },
        { key: "premium", label: "Premium", value: data.premium, color: SERIES.violet, href: "/dashboard/user-management/users?tier=premium" },
        {
          key: "industry",
          label: "Industry Pro",
          value: data.industry,
          color: SERIES.amber,
          href: "/dashboard/user-management/users?tier=pro_industry",
        },
      ]
    : [];

  return (
    <Panel title="Membership" subtitle="Plans members are on right now" action={<PanelLink href="/dashboard/user-management/overview" />}>
      {isLoading && !data ? (
        <Skeleton className="h-40" />
      ) : data ? (
        <>
          <p className="text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {formatCount(data.total)}
            <span className="ml-1.5 text-sm font-medium text-gray-500">members</span>
          </p>
          <div className="mt-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
            {tiers
              .filter((tier) => tier.value > 0)
              .map((tier) => (
                <div
                  key={tier.key}
                  className="h-full transition-[width] duration-700 ease-out first:rounded-l-full last:rounded-r-full"
                  style={{ width: `${pct(tier.value, data.total)}%`, backgroundColor: tier.color }}
                />
              ))}
          </div>
          <ul className="mt-4 space-y-1">
            {tiers.map((tier) => (
              <li key={tier.key}>
                <Link href={tier.href} className="group -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-gray-50">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: tier.color }} aria-hidden="true" />
                  <span className="flex-1 text-sm text-gray-700">{tier.label}</span>
                  <span className="text-sm font-semibold tabular-nums text-gray-900">{formatCount(tier.value)}</span>
                  <span className="w-12 text-right text-xs tabular-nums text-gray-500">{pct(tier.value, data.total)}%</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-gray-100 pt-3 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              {formatCount(data.complimentary)} on a free plan
            </span>
            <Link href="/dashboard/user-management/users?status=suspended" className="hover:text-gray-900">
              {formatCount(data.suspended)} suspended
            </Link>
          </div>
        </>
      ) : null}
    </Panel>
  );
}

export function SubscriptionPanel({ data, rangeLabel, isLoading }: { data?: SubscriptionHealth; rangeLabel?: string; isLoading: boolean }) {
  return (
    <Panel title="Subscriptions" subtitle="Paid plans and how they are moving" action={<PanelLink href="/dashboard/subscription/overview" />}>
      {isLoading && !data ? (
        <Skeleton className="h-40" />
      ) : data ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Active" value={formatCount(data.active)} />
            <Stat label="Renewing" value={formatCount(data.renewing)} />
            <Stat label="Canceling" value={formatCount(data.canceling)} tone={data.canceling ? "warning" : undefined} />
          </div>
          <dl className="mt-4 divide-y divide-gray-100 text-sm">
            <Row label={`Started · ${rangeLabel ?? "this range"}`} value={`+${formatCount(data.started)}`} positive={data.started > 0} />
            <Row label={`Ended · ${rangeLabel ?? "this range"}`} value={formatCount(data.ended)} />
            <Row label="Past due" value={formatCount(data.past_due)} alert={data.past_due > 0} />
            <Row label={`Refunded · ${rangeLabel ?? "this range"}`} value={formatMoney(data.refunded)} />
            <Row label="Free plans given" value={formatCount(data.complimentary)} />
          </dl>
        </>
      ) : null}
    </Panel>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warning" }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 ${tone === "warning" ? "bg-amber-50" : "bg-gray-50"}`}>
      <p className="text-[11px] font-medium text-gray-500">{label}</p>
      <p className={`mt-0.5 text-xl font-semibold tabular-nums ${tone === "warning" ? "text-amber-700" : "text-gray-900"}`}>{value}</p>
    </div>
  );
}

function Row({ label, value, positive, alert }: { label: string; value: string; positive?: boolean; alert?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2">
      <dt className="text-gray-600">{label}</dt>
      <dd className={`font-semibold tabular-nums ${alert ? "text-red-600" : positive ? "text-emerald-700" : "text-gray-900"}`}>{value}</dd>
    </div>
  );
}

const CONTENT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  posts: FileText,
  publications: Newspaper,
  jobs: Briefcase,
  products: Package,
  groups: Users,
  ads: Megaphone,
};

export function ContentPanel({ items, rangeLabel, isLoading }: { items?: ContentStat[]; rangeLabel?: string; isLoading: boolean }) {
  return (
    <Panel title="Content" subtitle={`Live now, and added in the ${rangeLabel?.toLowerCase() ?? "range"}`} className="h-full">
      {isLoading && !items ? (
        <Skeleton className="h-40" />
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {items?.map((item) => {
            const Icon = CONTENT_ICONS[item.key] ?? FileText;
            return (
              <li key={item.key}>
                <Link href={item.link} className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-gray-50">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 text-gray-500 group-hover:bg-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-sm text-gray-700">{item.label}</span>
                  <span className="text-sm font-semibold tabular-nums text-gray-900">{formatCount(item.live)}</span>
                  <span
                    className={`w-14 rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums ${
                      item.added > 0 ? "bg-emerald-50 text-emerald-700" : "bg-gray-50 text-gray-400"
                    }`}
                    title={`${item.added} added in the ${rangeLabel?.toLowerCase() ?? "range"}`}
                  >
                    +{formatCount(item.added)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-gray-500" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

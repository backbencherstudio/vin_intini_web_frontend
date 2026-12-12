"use client";

import { useGetSubscriptionOverviewQuery } from "@/feature/slice/admin/subscription/subscriptionApi";
import type { SubscriptionOverview } from "@/feature/slice/admin/subscription/subscriptionType";

interface OverViewStatusProps {
  /** The status the table is filtered by, so the matching card shows as selected. */
  activeStatus?: string;
  onSelectStatus?: (status: string) => void;
}

type Card = {
  key: string;
  label: string;
  value: string;
  subtitle: string;
  /** Table status filter this card applies when clicked. */
  status?: string;
  tone?: "default" | "warning" | "danger";
};

const formatMoney = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const buildCards = (data: SubscriptionOverview): Card[] => [
  {
    key: "active",
    label: "Active Subscribers",
    value: data.active.toLocaleString("en-US"),
    subtitle: `+${data.new_this_month.toLocaleString("en-US")} new this month`,
    status: "active",
  },
  {
    key: "mrr",
    label: "Monthly Recurring Revenue",
    value: formatMoney(data.mrr, data.currency),
    subtitle: `${formatMoney(data.mrr * 12, data.currency)} a year`,
  },
  {
    key: "canceling",
    label: "Canceling",
    value: data.canceling.toLocaleString("en-US"),
    subtitle: "Won't renew",
    status: "canceling",
    tone: "warning",
  },
  {
    key: "past_due",
    label: "Past Due",
    value: data.past_due.toLocaleString("en-US"),
    subtitle: "Renewal failed, retrying",
    status: "past_due",
    tone: "danger",
  },
  {
    key: "ended",
    label: "Ended This Month",
    value: data.ended_this_month.toLocaleString("en-US"),
    subtitle: "Canceled or expired",
  },
];

const toneClass: Record<NonNullable<Card["tone"]>, string> = {
  default: "text-headerColor",
  warning: "text-amber-600",
  danger: "text-red-600",
};

export default function OverViewStatus({
  activeStatus,
  onSelectStatus,
}: OverViewStatusProps) {
  const { data, isLoading, isError, refetch } =
    useGetSubscriptionOverviewQuery();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-lg border border-gray-200/80 bg-white p-4"
          >
            <div className="h-4 w-24 rounded bg-gray-100" />
            <div className="my-3 h-8 w-20 rounded bg-gray-200" />
            <div className="h-4 w-36 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
      >
        <span>Failed to load subscription summary.</span>
        <button
          type="button"
          onClick={() => refetch()}
          className="font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {buildCards(data.data).map((card) => {
        const isSelectable = Boolean(card.status && onSelectStatus);
        const isSelected = Boolean(card.status && card.status === activeStatus);
        const content = (
          <>
            <h3 className="truncate text-[13px] font-medium leading-[19.6px] text-[#777980]">
              {card.label}
            </h3>
            <p
              className={`truncate py-2.5 text-[26px] font-semibold leading-[125%] xl:text-[28px] ${toneClass[card.tone ?? "default"]}`}
            >
              {card.value}
            </p>
            <p
              className="truncate text-[12px] leading-[135%] text-[#777980]"
              title={card.subtitle}
            >
              {card.subtitle}
            </p>
          </>
        );
        const className = `rounded-lg border bg-white p-4 text-left transition-all ${
          isSelected
            ? "border-[#04A1B7] ring-1 ring-[#04A1B7]/25"
            : "border-gray-200/80"
        }`;

        return isSelectable ? (
          <button
            key={card.key}
            type="button"
            aria-pressed={isSelected}
            title={isSelected ? "Show all subscriptions" : `Show ${card.label.toLowerCase()} subscriptions`}
            onClick={() => onSelectStatus?.(isSelected ? "" : (card.status as string))}
            className={`${className} cursor-pointer hover:border-[#04A1B7]/60 hover:shadow-xs`}
          >
            {content}
          </button>
        ) : (
          <div key={card.key} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

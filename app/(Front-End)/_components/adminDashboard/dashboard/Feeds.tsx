"use client";

import type { ActivityEvent, RecentPayment } from "@/feature/slice/admin/dashboard/adminDashboardApi";
import { Briefcase, CreditCard, Flag, Mail, Megaphone, Newspaper, UserPlus } from "lucide-react";
import Link from "next/link";
import { Avatar, EmptyState, Panel, PanelLink, Skeleton, formatMoney, timeAgo } from "./ui";

export function RecentPaymentsPanel({ payments, isLoading }: { payments?: RecentPayment[]; isLoading: boolean }) {
  return (
    <Panel title="Latest payments" subtitle="Most recent first" action={<PanelLink href="/dashboard/transactions" />}>
      {isLoading && !payments ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : !payments?.length ? (
        <EmptyState>No payments yet.</EmptyState>
      ) : (
        <ul className="-mx-2 divide-y divide-gray-100">
          {payments.map((payment) => {
            const refunded = payment.refunded_amount > 0;
            const fullyRefunded = refunded && payment.refunded_amount >= payment.amount;
            const name = payment.member?.name ?? "Deleted member";
            return (
              <li key={payment.id} className="flex items-center gap-3 px-2 py-2.5">
                <Avatar name={name} src={payment.member?.avatar} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">{name}</p>
                  <p className="truncate text-xs text-gray-500">
                    <span
                      className={`mr-1.5 inline-block rounded px-1 py-px text-[10px] font-semibold uppercase tracking-wide ${
                        payment.kind === "ad" ? "bg-orange-50 text-orange-700" : "bg-[#04A1B7]/10 text-[#038A9D]"
                      }`}
                    >
                      {payment.kind === "ad" ? "Ad" : "Plan"}
                    </span>
                    {payment.description}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold tabular-nums ${fullyRefunded ? "text-gray-400 line-through" : "text-gray-900"}`}>
                    {formatMoney(payment.amount)}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {refunded ? (
                      <span className="text-red-600">{fullyRefunded ? "Refunded" : `${formatMoney(payment.refunded_amount)} refunded`}</span>
                    ) : (
                      timeAgo(payment.paid_at)
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

const EVENT_STYLES: Record<ActivityEvent["type"], { Icon: React.ComponentType<{ className?: string }>; className: string }> = {
  member_joined: { Icon: UserPlus, className: "bg-violet-50 text-violet-600" },
  subscription_paid: { Icon: CreditCard, className: "bg-[#04A1B7]/10 text-[#038A9D]" },
  ad_purchased: { Icon: Megaphone, className: "bg-orange-50 text-orange-600" },
  report_filed: { Icon: Flag, className: "bg-red-50 text-red-600" },
  publication_added: { Icon: Newspaper, className: "bg-sky-50 text-sky-600" },
  job_posted: { Icon: Briefcase, className: "bg-emerald-50 text-emerald-600" },
  contact_message: { Icon: Mail, className: "bg-gray-100 text-gray-600" },
};

export function ActivityPanel({ events, isLoading }: { events?: ActivityEvent[]; isLoading: boolean }) {
  return (
    <Panel title="Recent activity" subtitle="Across the whole platform">
      {isLoading && !events ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : !events?.length ? (
        <EmptyState>Nothing has happened yet.</EmptyState>
      ) : (
        <ol className="relative -mx-2">
          {events.map((event, index) => {
            const style = EVENT_STYLES[event.type] ?? EVENT_STYLES.contact_message;
            const last = index === events.length - 1;
            return (
              <li key={event.id} className="relative">
                {!last && <span className="absolute left-[25px] top-10 h-[calc(100%-28px)] w-px bg-gray-100" aria-hidden="true" />}
                <Link href={event.link} className="flex items-start gap-3 rounded-lg px-2 py-2 transition hover:bg-gray-50">
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.className}`}>
                    <style.Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900">{event.title}</span>
                    <span className="block truncate text-xs text-gray-500">{event.detail}</span>
                  </span>
                  <time dateTime={event.at} className="shrink-0 pt-0.5 text-[11px] text-gray-400" title={new Date(event.at).toLocaleString()}>
                    {timeAgo(event.at)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}

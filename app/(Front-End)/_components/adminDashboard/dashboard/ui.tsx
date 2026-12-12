"use client";

import emptyImage from "@/public/empty_user.jpg";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/** Chart colours, checked for colour-blind separation: brand teal first, then violet and amber/orange. */
export const SERIES = {
  teal: "#04A1B7",
  violet: "#6A4CE2",
  amber: "#F2A600",
  orange: "#F47230",
} as const;

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const count = new Intl.NumberFormat("en-US");

export const formatMoney = (value: number) => usd.format(value || 0);
/** Whole dollars for headline numbers over $10k, cents below. */
export const formatHeadlineMoney = (value: number) => (Math.abs(value) >= 10000 ? usdWhole : usd).format(value || 0);
export const formatMoneyAxis = (value: number) => (Math.abs(value) >= 1000 ? usdCompact.format(value) : usdWhole.format(value));
export const formatCount = (value: number) => count.format(value || 0);

/** "3 min ago", "Yesterday", "Dec 4". */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-md animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none ${className}`}
    >
      <header className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">{children}</div>
    </section>
  );
}

export function PanelLink({ href, children = "View all" }: { href: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-[#038A9D] transition hover:bg-[#04A1B7]/10"
    >
      {children}
    </Link>
  );
}

/**
 * Change against the previous range. Up is good for every figure shown with it.
 * null means there was nothing to compare with, which is said rather than shown as +100%.
 */
export function Delta({ value, compact = false }: { value: number | null; compact?: boolean }) {
  if (value === null) {
    return <span className="text-xs text-gray-400">{compact ? "—" : "No earlier data"}</span>;
  }
  const flat = Math.abs(value) < 0.05;
  const up = value > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat ? "bg-gray-100 text-gray-600" : up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${tone}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {flat ? "0%" : `${Math.abs(value).toLocaleString("en-US", { maximumFractionDigits: 1 })}%`}
      <span className="sr-only">{flat ? "no change" : up ? "increase" : "decrease"}</span>
    </span>
  );
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = (!failed && src) || emptyImage;
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-100"
      style={{ width: size, height: size }}
    >
      <Image
        src={url}
        alt={name}
        fill
        sizes={`${size}px`}
        unoptimized={url !== emptyImage}
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-gray-100 ${className}`} />;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 items-center justify-center py-10 text-center text-sm text-gray-400">{children}</div>;
}

/** Shared tooltip shell for the charts. */
export function TooltipCard({ title, rows }: { title: string; rows: { label: string; value: string; color?: string; strong?: boolean }[] }) {
  return (
    <div className="min-w-[180px] rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-gray-900">{title}</p>
      <dl className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-gray-600">
              {row.color && <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: row.color }} aria-hidden="true" />}
              {row.label}
            </dt>
            <dd className={`tabular-nums ${row.strong ? "font-semibold text-gray-900" : "text-gray-800"}`}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

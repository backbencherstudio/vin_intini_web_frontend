"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import type { InsightPerson } from "@/feature/slice/admin/user-management/userTypes";
import emptyImage from "@/public/empty_user.jpg";
import Image from "next/image";
import { useState } from "react";

/** Formats an amount as currency; falls back to a plain number for unknown currency codes. */
export const money = (amount: string | number | null | undefined, currency = "USD") => {
  if (amount === null || amount === undefined || amount === "" || Number.isNaN(Number(amount))) return "—";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(Number(amount));
  } catch {
    return `${Number(amount).toFixed(2)} ${String(currency).toUpperCase()}`;
  }
};

/** "09 Dec 2026" from an ISO timestamp; passes through values that are already formatted. */
export const shortDate = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (!/^\d{4}-\d{2}-\d{2}/.test(value) || Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const isKnown = (value: string | null | undefined): value is string =>
  Boolean(value && value.trim() && value.trim().toLowerCase() !== "unknown");

/** "Chrome · Windows" — drops unknown parts and ones repeated inside another (e.g. "Web" vs "Web Browser"). */
export const deviceLabel = (...parts: (string | null | undefined)[]) => {
  const known = [...new Set(parts.filter(isKnown).map((part) => part.trim()))];
  const kept = known.filter(
    (part) => !known.some((other) => other !== part && other.toLowerCase().includes(part.toLowerCase())),
  );
  return kept.join(" · ");
};

/** Location text, or null when it is missing / "Unknown". */
export const knownLocation = (value: string | null | undefined) => (isKnown(value) ? value : null);

/**
 * `fill` image that shows `fallback` when there is no URL or the file fails to
 * load (uploads missing on the server render as broken images otherwise).
 * The parent must be `relative` and sized.
 */
export function SafeImage({
  src,
  alt,
  className,
  fallback,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <>{fallback}</>;
  return <Image src={src} alt={alt} fill unoptimized className={className} onError={() => setFailedSrc(src)} />;
}

export function Card({
  title,
  icon,
  action,
  children,
  tone = "default",
}: {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <section
      className={`rounded-xl border p-4 ${tone === "warning" ? "border-amber-200 bg-amber-50/50" : "border-gray-200 bg-white"}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          {icon}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2 first:pt-0 last:pb-0">
      <dt className="text-gray-500">{label}</dt>
      <dd className="col-span-2 flex flex-wrap items-center gap-1.5 break-words text-gray-900">{children}</dd>
    </div>
  );
}

export function StatRow({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  highlight?: string;
}) {
  return (
    <div className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
      <dt className="flex items-center gap-1.5 text-gray-500">
        {icon}
        {label}
      </dt>
      <dd className={`font-semibold tabular-nums ${highlight ?? "text-gray-900"}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </dd>
    </div>
  );
}

export function MiniField({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-gray-900">{value || "—"}</dd>
    </div>
  );
}

export function Logo({ src, fallback }: { src?: string | null; fallback: React.ReactNode }) {
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 text-gray-400">
      {src ? <Image src={src} alt="" fill unoptimized className="object-contain p-1" /> : fallback}
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-gray-500">{text}</p>;
}

const PILL_TONES: Record<string, string> = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  red: "border-red-200 bg-red-50 text-red-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  blue: "border-sky-200 bg-sky-50 text-sky-700",
  gray: "border-gray-200 bg-gray-50 text-gray-600",
};

const STATUS_TONE: Record<string, keyof typeof PILL_TONES> = {
  active: "green",
  accepted: "green",
  published: "green",
  succeeded: "green",
  paid: "green",
  successful: "green",
  resolved: "green",
  approved: "green",
  hidden: "red",
  rejected: "red",
  failed: "red",
  deleted: "red",
  banned: "red",
  canceled: "red",
  cancelled: "red",
  refunded: "amber",
  pending: "amber",
  reviewed: "blue",
  paused: "amber",
  draft: "gray",
  expired: "gray",
  dismissed: "gray",
  archive: "gray",
  closed: "gray",
};

/** Colored status label; the tone is inferred from common status words. */
export function Pill({ children, tone }: { children: React.ReactNode; tone?: keyof typeof PILL_TONES }) {
  const key = String(children ?? "").toLowerCase();
  const resolved = tone ?? STATUS_TONE[key] ?? "gray";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${PILL_TONES[resolved]}`}>
      {String(children ?? "").replaceAll("_", " ")}
    </span>
  );
}

/** Another member referenced in a list; clicking opens their details in the inspector. */
export function PersonCell({ person, note }: { person: InsightPerson | null | undefined; note?: React.ReactNode }) {
  const { openUser } = useAdminInspector();
  const [imageFailed, setImageFailed] = useState(false);

  if (!person) {
    return <span className="italic text-gray-400">Account no longer exists</span>;
  }

  return (
    <button
      type="button"
      onClick={() => openUser(person.id)}
      className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer group"
      title="View user details"
    >
      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-100">
        <Image
          src={(!imageFailed && person.profile_image_url) || emptyImage}
          alt=""
          fill
          sizes="32px"
          unoptimized={Boolean(person.profile_image_url) && !imageFailed}
          onError={() => setImageFailed(true)}
          className={`object-cover ${person.is_deleted ? "grayscale" : ""}`}
        />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium text-gray-900 group-hover:text-[#04A1B7] group-hover:underline">
            {person.name}
          </span>
          {person.is_suspended && <Pill tone="red">suspended</Pill>}
          {person.is_deleted && <Pill tone="gray">deleted</Pill>}
        </span>
        <span className="block truncate text-xs text-gray-500">{note ?? person.email ?? (person.username ? `@${person.username}` : "")}</span>
      </span>
    </button>
  );
}

/** Segmented control with optional counts. */
export function SubTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: NoInfer<T>) => void;
  options: { id: NoInfer<T>; label: string; count?: number }[];
}) {
  return (
    <div role="tablist" className="flex flex-wrap items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              selected ? "bg-[#04A1B7] font-semibold text-white shadow-sm" : "text-gray-600 hover:bg-white hover:text-gray-900"
            }`}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  selected ? "bg-white/25 text-white" : "bg-gray-200/70 text-gray-600"
                }`}
              >
                {option.count.toLocaleString()}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function BoolChip({ value, yes = "Yes", no = "No" }: { value: boolean; yes?: string; no?: string }) {
  return <Pill tone={value ? "green" : "gray"}>{value ? yes : no}</Pill>;
}

"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { useGetAdminUserDetailsQuery } from "@/feature/slice/admin/user-management";
import type { AdminUserDetails } from "@/feature/slice/admin/user-management/userTypes";
import { ArrowRight, BadgeCheck, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { BoolChip, Pill } from "./userDetails/UserDetailsUi";
import {
  adminUserProfileHref,
  CopyEmailButton,
  hasSafetyFlags,
  StatusBadge,
  StatusBanners,
  SuspendControl,
  TierBadge,
  UserAvatar,
} from "./userDetails/UserIdentity";

/**
 * Compact summary of a member shown in the admin inspector modal: who they
 * are, whether anything needs attention, and the key numbers. The complete
 * record lives on the full profile page.
 */
export default function AdminUserQuickView({ userId }: { userId: number }) {
  const { data: response, isLoading, isError, error, refetch } = useGetAdminUserDetailsQuery(userId);
  const user = response?.data;

  if (isLoading) {
    return (
      <div className="space-y-4 py-1" aria-busy="true">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 animate-pulse rounded-full bg-gray-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
        <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (isError || !user) {
    const notFound = (error as { status?: number } | undefined)?.status === 404;
    return (
      <div role="alert" className="py-10 text-center">
        <p className="text-sm text-red-600">{notFound ? "This user no longer exists." : "Could not load this user's details."}</p>
        {!notFound && (
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-[#04A1B7] px-4 py-2 text-sm font-medium text-white hover:bg-[#038A9D] cursor-pointer"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return <QuickViewContent user={user} />;
}

function QuickViewContent({ user }: { user: AdminUserDetails }) {
  const { close } = useAdminInspector();
  const counts = user.counts ?? {};
  const moderation = user.moderation ?? { reports_against: 0, open_reports_against: 0, hidden_posts: 0 };
  const lastLogin = user.last_login;
  const lastSeenWhere = [lastLogin?.device, lastLogin?.location]
    .filter((part) => part && part.toLowerCase() !== "unknown")
    .join(" · ");
  const subscription = user.subscription;

  const stats = [
    { label: "Posts", value: counts.posts ?? 0 },
    { label: "Connections", value: counts.connections ?? 0 },
    { label: "Followers", value: counts.followers ?? 0 },
    { label: "Groups", value: counts.groups ?? 0 },
    { label: "Reports against", value: moderation.reports_against, alert: moderation.open_reports_against > 0 },
    { label: "Payments", value: counts.transactions ?? 0 },
  ];

  const safetyNotes = [
    moderation.open_reports_against > 0 &&
      `${moderation.open_reports_against} open report${moderation.open_reports_against === 1 ? "" : "s"}`,
    moderation.hidden_posts > 0 && `${moderation.hidden_posts} hidden post${moderation.hidden_posts === 1 ? "" : "s"}`,
  ].filter(Boolean);

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center gap-3">
        <UserAvatar user={user} size={56} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="truncate text-base font-semibold text-gray-900">{user.full_name}</h2>
            {user.is_verified && (
              <span title="Email verified" className="inline-flex text-[#04A1B7]">
                <BadgeCheck className="h-4 w-4" />
              </span>
            )}
            <StatusBadge user={user} />
            <TierBadge tier={user.tier} />
            {user.is_admin && <Pill tone="blue">admin</Pill>}
          </div>
          {user.title && <p className="truncate text-gray-600">{user.title}</p>}
          <p className="text-xs text-gray-500">
            {user.username ? `@${user.username} · ` : ""}ID {user.id}
          </p>
        </div>
      </div>

      <StatusBanners user={user} compact />

      {hasSafetyFlags(user) && (
        <Link
          href={adminUserProfileHref(user.id, "safety")}
          onClick={close}
          className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 transition hover:bg-amber-100"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span className="flex-1">Needs attention: {safetyNotes.join(" · ")}</span>
          <span className="font-semibold">Review</span>
        </Link>
      )}

      <dl className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2.5">
            <dt className="text-[11px] text-gray-500">{stat.label}</dt>
            <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${stat.alert ? "text-amber-700" : "text-gray-900"}`}>
              {stat.value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>

      <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 px-4 py-1">
        <QuickRow label="Email">
          <span className="break-all">{user.email}</span>
          <BoolChip value={Boolean(user.is_verified || user.email_verified_at)} yes="Verified" no="Unverified" />
        </QuickRow>
        <QuickRow label="Phone">{user.mobile || "—"}</QuickRow>
        <QuickRow label="Location">{user.location || "—"}</QuickRow>
        <QuickRow label="Joined">{user.member_since || "—"}</QuickRow>
        <QuickRow label="Last active">
          {lastLogin?.at_human ? (
            <span>
              {lastLogin.at_human}
              {lastSeenWhere && <span className="text-gray-500"> · {lastSeenWhere}</span>}
            </span>
          ) : (
            "Never signed in"
          )}
        </QuickRow>
        <QuickRow label="Plan">
          {subscription?.is_subscribed && subscription.plan_name ? subscription.plan_name : "No paid plan"}
        </QuickRow>
      </dl>

      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-wrap items-start gap-2">
          <CopyEmailButton email={user.email} />
          <SuspendControl user={user} align="start" />
        </div>
        <Link
          href={adminUserProfileHref(user.id)}
          onClick={close}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#04A1B7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#038A9D]"
        >
          View full profile
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function QuickRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="flex flex-wrap items-center gap-1.5 text-gray-900">{children}</dd>
    </div>
  );
}

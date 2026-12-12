"use client";

import { useGetAdminUserDetailsQuery } from "@/feature/slice/admin/user-management";
import type { AdminUserDetails } from "@/feature/slice/admin/user-management/userTypes";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  CreditCard,
  EyeOff,
  FileText,
  Flag,
  GraduationCap,
  History,
  KeyRound,
  Mail,
  ShieldAlert,
  Target,
  UserSearch,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BoolChip,
  Card,
  deviceLabel,
  InfoRow,
  knownLocation,
  Logo,
  MiniField,
  money,
  Pill,
  shortDate,
  StatRow,
} from "./userDetails/UserDetailsUi";
import {
  CopyEmailButton,
  hasSafetyFlags,
  StatusBadge,
  StatusBanners,
  SuspendControl,
  TierBadge,
  tierListLink,
  USERS_LIST_HREF,
  UserAvatar,
} from "./userDetails/UserIdentity";
import AccountAccessCard from "./userDetails/AccountAccessCard";
import ComplimentaryPlanControl from "./userDetails/ComplimentaryPlanControl";
import {
  ActivityTab,
  BillingTab,
  BusinessTab,
  NetworkTab,
  RecentPosts,
  RecentSignIns,
  SecurityTab,
  TrustSafetyTab,
} from "./userDetails/UserInsightTabs";

const TABS = ["overview", "profile", "activity", "network", "safety", "security", "billing", "business"] as const;
type Tab = (typeof TABS)[number];

const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab === value);

/**
 * Full admin record of a member account. The account summary stays in a side
 * column while the tabs cover everything the member did on the platform. The
 * active tab lives in the URL (?tab=…), so a view can be shared, bookmarked
 * and restored with the browser's Back button.
 */
export default function AdminUserProfilePage({ userId }: { userId: string }) {
  const { data: response, isLoading, isError, error, refetch } = useGetAdminUserDetailsQuery(userId);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requestedTab = searchParams.get("tab");
  const tab: Tab = isTab(requestedTab) ? requestedTab : "overview";

  const setTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "overview") params.delete("tab");
    else params.set("tab", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const user = response?.data;

  if (isLoading) return <PageSkeleton />;

  if (isError || !user) {
    const notFound = (error as { status?: number } | undefined)?.status === 404;
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
        <UserSearch className="mx-auto h-10 w-10 text-gray-300" />
        <h1 className="mt-3 text-base font-semibold text-gray-900">{notFound ? "User not found" : "Could not load this user"}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {notFound
            ? "This account does not exist or was permanently removed."
            : "Something went wrong while loading the account. Please try again."}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            href={USERS_LIST_HREF}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Back to users
          </Link>
          {!notFound && (
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-[#04A1B7] px-4 py-2 text-sm font-medium text-white hover:bg-[#038A9D] cursor-pointer"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const counts = user.counts ?? {};
  const sum = (...values: (number | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
  // A closed account has lost its profile, so check that before onboarding.
  const list = user.is_purged
    ? { label: "users", href: USERS_LIST_HREF }
    : user.is_deleted
      ? { label: "Deletion requests", href: "/dashboard/user-management/deletion-requests" }
      : user.onboarding_complete === false
        ? { label: "Incomplete sign-ups", href: `${USERS_LIST_HREF}?status=incomplete` }
        : tierListLink(user.tier);

  const tabs: { id: Tab; label: string; count?: number; alert?: boolean }[] = [
    { id: "overview", label: "Overview" },
    { id: "profile", label: "Profile" },
    { id: "activity", label: "Activity", count: sum(counts.posts, counts.comments, counts.replies) },
    { id: "network", label: "Network", count: sum(counts.connections, counts.followers, counts.groups) },
    {
      id: "safety",
      label: "Trust & Safety",
      count: sum(counts.reports_against, counts.reports_filed),
      alert: hasSafetyFlags(user),
    },
    { id: "security", label: "Security", count: counts.logins },
    { id: "billing", label: "Billing", count: counts.transactions },
    { id: "business", label: "Business", count: sum(counts.jobs, counts.job_applications, counts.products, counts.publications) },
  ];

  return (
    <div className="space-y-5 text-sm">
      <Link
        href={list.href}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-[#04A1B7]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {list.label}
      </Link>

      <ProfileHeader user={user} />
      <StatusBanners user={user} />
      {tab !== "safety" && <AttentionBanner user={user} onReview={() => setTab("safety")} />}

      <div
        role="tablist"
        aria-label="User record sections"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition cursor-pointer ${
              tab === item.id ? "border-[#04A1B7] text-[#04A1B7]" : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  item.alert ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-600"
                }`}
              >
                {item.count.toLocaleString()}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        {/* On narrow screens the tab content comes first; the summary follows it. */}
        <aside className="order-2 grid gap-4 md:grid-cols-2 xl:order-1 xl:grid-cols-1" aria-label="Account summary">
          <PlanCard user={user} />
          <AccountCard user={user} />
          <SignInCard user={user} />
          <AccountAccessCard user={user} />
        </aside>

        <section className="order-1 min-w-0 xl:order-2">
          <div role="tabpanel">
            {tab === "overview" && <OverviewTab user={user} onNavigate={setTab} />}
            {tab === "profile" && <ProfileTab user={user} />}
            {tab === "activity" && <ActivityTab user={user} />}
            {tab === "network" && <NetworkTab user={user} />}
            {tab === "safety" && <TrustSafetyTab user={user} />}
            {tab === "security" && <SecurityTab user={user} />}
            {tab === "billing" && <BillingTab user={user} />}
            {tab === "business" && <BusinessTab user={user} />}
          </div>
        </section>
      </div>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading user">
      <div className="h-3 w-56 animate-pulse rounded bg-gray-100" />
      <div className="h-28 animate-pulse rounded-2xl bg-gray-100" />
      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="h-64 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-48 animate-pulse rounded-xl bg-gray-100" />
        </div>
        <div className="space-y-4">
          <div className="h-12 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-72 animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header & summary column                                            */
/* ------------------------------------------------------------------ */

function ProfileHeader({ user }: { user: AdminUserDetails }) {
  return (
    <header className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <UserAvatar user={user} size={72} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold text-gray-900">{user.full_name}</h1>
            {user.is_verified && (
              <span title="Email verified" className="inline-flex text-[#04A1B7]">
                <BadgeCheck className="h-5 w-5" />
              </span>
            )}
            <StatusBadge user={user} />
            <TierBadge tier={user.tier} />
            {user.is_admin && <Pill tone="blue">admin</Pill>}
          </div>
          {user.title && <p className="mt-0.5 truncate text-sm text-gray-600">{user.title}</p>}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
            {user.username && <span>@{user.username}</span>}
            {user.username && <span className="text-gray-300">•</span>}
            <span>ID {user.id}</span>
            {user.member_since && (
              <>
                <span className="text-gray-300">•</span>
                <span>Joined {user.member_since}</span>
              </>
            )}
            {user.last_login?.at_human && (
              <>
                <span className="text-gray-300">•</span>
                <span>Last active {user.last_login.at_human}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-start gap-2 md:max-w-sm md:justify-end">
        <CopyEmailButton email={user.email} />
        <SuspendControl user={user} />
      </div>
    </header>
  );
}

/** Open reports / hidden posts, surfaced above every tab so they can't be missed. */
function AttentionBanner({ user, onReview }: { user: AdminUserDetails; onReview: () => void }) {
  if (!hasSafetyFlags(user)) return null;
  const moderation = user.moderation ?? { reports_against: 0, open_reports_against: 0, hidden_posts: 0 };
  const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const notes = [
    moderation.open_reports_against > 0 && plural(moderation.open_reports_against, "open report"),
    moderation.hidden_posts > 0 && plural(moderation.hidden_posts, "hidden post"),
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 sm:flex-row sm:items-center">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <ShieldAlert className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-amber-900">This account needs review</p>
        <p className="text-xs text-amber-800">{notes.join(" · ")} waiting for a moderator decision.</p>
      </div>
      <button
        type="button"
        onClick={onReview}
        className="shrink-0 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 cursor-pointer"
      >
        Review reports
      </button>
    </div>
  );
}

/** Compact label / value row for the narrow summary column. */
function Field({ label, children, stacked = false }: { label: string; children: React.ReactNode; stacked?: boolean }) {
  if (stacked) {
    return (
      <div className="py-2 first:pt-0 last:pb-0">
        <dt className="text-gray-500">{label}</dt>
        <dd className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-gray-900">{children}</dd>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 py-2 first:pt-0 last:pb-0">
      <dt className="text-gray-500">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-1.5 break-words text-gray-900">{children}</dd>
    </div>
  );
}

function AccountCard({ user }: { user: AdminUserDetails }) {
  return (
    <Card title="Account" icon={<Mail className="h-4 w-4 text-gray-400" />}>
      <dl className="divide-y divide-gray-100">
        <Field label="Email" stacked>
          <span className="min-w-0 [overflow-wrap:anywhere]">{user.email}</span>
          <BoolChip value={Boolean(user.is_verified || user.email_verified_at)} yes="Verified" no="Unverified" />
        </Field>
        <Field label="User ID">
          <span className="font-mono text-xs">{user.id}</span>
        </Field>
        <Field label="Phone">{user.mobile || "—"}</Field>
        <Field label="Location">{user.location || "—"}</Field>
        <Field label="Member since">{user.member_since || "—"}</Field>
        <Field label="Terms accepted">{user.terms_accepted_at || "—"}</Field>
      </dl>
    </Card>
  );
}

function SignInCard({ user }: { user: AdminUserDetails }) {
  const lastLogin = user.last_login;
  const device = deviceLabel(lastLogin?.browser, lastLogin?.device);
  const security = user.security;

  return (
    <Card title="Sign-in & security" icon={<KeyRound className="h-4 w-4 text-gray-400" />}>
      <dl className="divide-y divide-gray-100">
        <Field label="Last sign-in">
          {lastLogin?.at ? (
            <span>
              {lastLogin.at}
              {lastLogin.at_human && <span className="block text-xs text-gray-500">{lastLogin.at_human}</span>}
            </span>
          ) : (
            "Never"
          )}
        </Field>
        {lastLogin && (
          <>
            <Field label="Device">{device || "—"}</Field>
            <Field label="Location">{knownLocation(lastLogin.location) || <span className="text-gray-400">Not detected</span>}</Field>
            <Field label="IP address">
              <span className="font-mono text-xs">{lastLogin.ip_address || "—"}</span>
            </Field>
          </>
        )}
        <Field label="Sessions">{(user.active_sessions ?? 0).toLocaleString()} active</Field>
        <Field label="Two-factor">
          <BoolChip value={Boolean(security?.two_factor_enabled)} yes="Enabled" no="Off" />
        </Field>
        <Field label="Password">
          <BoolChip value={Boolean(security?.has_password)} yes="Set" no="Not set" />
        </Field>
      </dl>
    </Card>
  );
}

function PlanCard({ user }: { user: AdminUserDetails }) {
  const subscription = user.subscription;
  const subscribed = Boolean(subscription?.is_subscribed);

  return (
    <Card title="Plan" icon={<CreditCard className="h-4 w-4 text-gray-400" />}>
      <dl className="divide-y divide-gray-100">
        <Field label="Membership">
          <TierBadge tier={user.tier} />
        </Field>
        {subscribed ? (
          <>
            <Field label="Plan">
              {subscription?.is_complimentary
                ? (subscription?.plan_name || "—").replace(/\s+(monthly|yearly)$/i, "")
                : subscription?.plan_name || "—"}
              {subscription?.is_complimentary ? (
                <Pill>complimentary</Pill>
              ) : (
                subscription?.status && <Pill>{subscription.status}</Pill>
              )}
            </Field>
            {subscription?.is_complimentary ? (
              <Field label="Access until">
                {subscription?.current_period_end ? shortDate(subscription.current_period_end) : "No end date"}
              </Field>
            ) : (
              <>
                {subscription?.billing_rate != null && (
                  <Field label="Price">
                    {money(subscription.billing_rate)}
                    {subscription.billing_cycle ? ` / ${subscription.billing_cycle}` : ""}
                  </Field>
                )}
                <Field label={subscription?.cancel_at_period_end ? "Ends on" : "Renews on"}>
                  {shortDate(subscription?.current_period_end)}
                </Field>
              </>
            )}
          </>
        ) : (
          <Field label="Subscription">
            <span className="text-gray-500">No paid plan</span>
          </Field>
        )}
      </dl>
      <ComplimentaryPlanControl user={user} />
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                           */
/* ------------------------------------------------------------------ */

function OverviewTab({ user, onNavigate }: { user: AdminUserDetails; onNavigate: (tab: Tab) => void }) {
  const counts = user.counts ?? {};
  const moderation = user.moderation ?? { reports_against: 0, open_reports_against: 0, hidden_posts: 0 };
  const flagged = hasSafetyFlags(user) || user.is_suspended;

  const snapshot: { label: string; value: number; tab: Tab }[] = [
    { label: "Posts", value: counts.posts ?? 0, tab: "activity" },
    { label: "Comments & replies", value: (counts.comments ?? 0) + (counts.replies ?? 0), tab: "activity" },
    { label: "Posts liked", value: counts.likes_given ?? 0, tab: "activity" },
    { label: "Connections", value: counts.connections ?? 0, tab: "network" },
    { label: "Followers", value: counts.followers ?? 0, tab: "network" },
    { label: "Groups", value: counts.groups ?? 0, tab: "network" },
    { label: "Messages sent", value: user.messaging?.messages_sent ?? 0, tab: "network" },
    { label: "Payments", value: counts.transactions ?? 0, tab: "billing" },
  ];

  const viewAll = (target: Tab, label = "View all") => (
    <button type="button" onClick={() => onNavigate(target)} className="text-xs font-semibold text-[#04A1B7] hover:underline cursor-pointer">
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Key numbers as one compact strip; each opens the tab with the full list. */}
      <section aria-label="Activity snapshot" className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8">
          {snapshot.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.tab)}
              title={`Open ${item.tab}`}
              className="-mb-px -mr-px border-b border-r border-gray-100 px-4 py-3 text-left transition hover:bg-[#04A1B7]/5 cursor-pointer"
            >
              <p className="text-2xl font-semibold tabular-nums text-gray-900">{item.value.toLocaleString()}</p>
              <p className="mt-0.5 truncate text-xs text-gray-500">{item.label}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Recent posts" icon={<FileText className="h-4 w-4 text-gray-400" />} action={viewAll("activity")}>
          <RecentPosts userId={user.id} />
        </Card>
        <Card title="Recent sign-ins" icon={<History className="h-4 w-4 text-gray-400" />} action={viewAll("security")}>
          <RecentSignIns userId={user.id} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="Trust & Safety"
          tone={flagged ? "warning" : "default"}
          icon={<ShieldAlert className={`h-4 w-4 ${flagged ? "text-amber-600" : "text-gray-400"}`} />}
          action={viewAll("safety")}
        >
          <dl className="divide-y divide-gray-100">
            <StatRow
              label="Open reports"
              value={moderation.open_reports_against}
              icon={<Flag className="h-3.5 w-3.5" />}
              highlight={moderation.open_reports_against > 0 ? "text-amber-700" : undefined}
            />
            <StatRow label="Total reports" value={moderation.reports_against} icon={<AlertTriangle className="h-3.5 w-3.5" />} />
            <StatRow
              label="Hidden posts"
              value={moderation.hidden_posts}
              icon={<EyeOff className="h-3.5 w-3.5" />}
              highlight={moderation.hidden_posts > 0 ? "text-red-600" : undefined}
            />
            <StatRow label="Blocked by others" value={counts.blocked_this_user ?? 0} icon={<Ban className="h-3.5 w-3.5" />} />
            <StatRow label="Reports filed by member" value={counts.reports_filed ?? 0} icon={<Flag className="h-3.5 w-3.5" />} />
          </dl>
          {!flagged && <p className="mt-2 text-xs text-gray-500">No open issues on this account.</p>}
        </Card>

        <Card
          title="Engagement"
          action={viewAll("network", "View network")}
        >
          <dl className="divide-y divide-gray-100">
            <StatRow label="Connections" value={counts.connections ?? 0} />
            <StatRow label="Pending requests" value={(counts.pending_sent ?? 0) + (counts.pending_received ?? 0)} />
            <StatRow label="Followers" value={counts.followers ?? 0} />
            <StatRow label="Following" value={counts.following ?? 0} />
            <StatRow label="Companies followed" value={counts.company_follows ?? 0} />
            <StatRow label="Conversations" value={user.messaging?.conversations ?? 0} />
          </dl>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile                                                            */
/* ------------------------------------------------------------------ */

/** A labelled row of tags, e.g. a member's interests or skills. */
function ChipGroup({
  label,
  items,
  empty,
  accent = false,
}: {
  label: string;
  items: { key: string; name: string }[];
  empty: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      {items.length ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item.key}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                accent ? "border-[#04A1B7]/20 bg-[#04A1B7]/5 text-[#038A9D]" : "border-gray-200 bg-gray-50 text-gray-700"
              }`}
            >
              {item.name}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-0.5 text-sm text-gray-400">{empty}</p>
      )}
    </div>
  );
}

function ProfileTab({ user }: { user: AdminUserDetails }) {
  const profile = user.profile;
  const professions = Array.isArray(profile?.profession) ? profile.profession.join(", ") : profile?.profession;
  const interests = Array.isArray(profile?.interests) ? profile.interests.filter(Boolean) : [];
  const skills = profile?.skills ?? [];
  const privacy = user.privacy;
  const preference = user.job_preference;
  const experiences = user.experiences ?? [];
  const educations = user.educations ?? [];

  return (
    <div className="space-y-4">
      <Card title="About">
        <p className="whitespace-pre-wrap leading-6 text-gray-700">
          {user.about || profile?.about || <span className="text-gray-400">No profile summary provided.</span>}
        </p>
        {/* Only what members still fill in; education lives in the Education card below. */}
        <dl className="mt-4 grid gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <MiniField label="Profession" value={professions} />
          {/* As the member set them on their profile; experience and education are listed below. */}
          <MiniField label="Current company" value={profile?.current_position?.name} />
          <MiniField label="Current institution" value={profile?.current_institute?.name} />
          <MiniField label="Address" value={[profile?.address, profile?.postal_code].filter(Boolean).join(", ")} />
        </dl>
        <div className="mt-4 space-y-4 border-t border-gray-100 pt-4">
          <ChipGroup label="Interests" items={interests.map((name) => ({ key: name, name }))} empty="No interests chosen." />
          <ChipGroup
            label="Skills"
            items={skills.map((skill) => ({ key: String(skill.id), name: skill.name }))}
            empty="No skills added."
            accent
          />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Privacy & notifications" icon={<Bell className="h-4 w-4 text-gray-400" />}>
          {privacy ? (
            <dl className="divide-y divide-gray-100">
              <InfoRow label="Profile visible to"><span className="capitalize">{(privacy.profile_visibility ?? "—").replaceAll("_", " ")}</span></InfoRow>
              <InfoRow label="Activity visible to"><span className="capitalize">{(privacy.activity_visibility ?? "—").replaceAll("_", " ")}</span></InfoRow>
              <InfoRow label="Job alerts"><BoolChip value={privacy.notify_jobs} yes="On" no="Off" /></InfoRow>
              <InfoRow label="Publication alerts"><BoolChip value={privacy.notify_publications} yes="On" no="Off" /></InfoRow>
              <InfoRow label="Residency alerts"><BoolChip value={privacy.notify_residency} yes="On" no="Off" /></InfoRow>
              <InfoRow label="Offers"><BoolChip value={privacy.notify_offers} yes="On" no="Off" /></InfoRow>
            </dl>
          ) : (
            <p className="text-gray-500">Profile setup not completed.</p>
          )}
        </Card>

        <Card title="Job preference" icon={<Target className="h-4 w-4 text-gray-400" />}>
          {preference ? (
            <dl className="divide-y divide-gray-100">
              <InfoRow label="Looking for">{preference.job_title || preference.position || "—"}</InfoRow>
              <InfoRow label="Category"><span className="capitalize">{preference.category?.replaceAll("_", " ") || "—"}</span></InfoRow>
              <InfoRow label="Work mode"><span className="capitalize">{preference.work_mode?.replaceAll("_", " ") || "—"}</span></InfoRow>
              <InfoRow label="Employment"><span className="capitalize">{preference.employment_type?.replaceAll("_", " ") || "—"}</span></InfoRow>
              <InfoRow label="Level / experience">{[preference.level, preference.experience].filter(Boolean).join(" · ") || "—"}</InfoRow>
              <InfoRow label="Salary">{preference.salary || "—"}</InfoRow>
              <InfoRow label="Location">{preference.location || "—"}</InfoRow>
            </dl>
          ) : (
            <p className="text-gray-500">No job preference saved.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Experience (${experiences.length})`} icon={<Briefcase className="h-4 w-4 text-gray-400" />}>
          {experiences.length === 0 ? (
            <p className="text-gray-500">No experience added.</p>
          ) : (
            <ul className="space-y-4">
              {experiences.map((experience) => (
                <li key={experience.id} className="flex gap-3">
                  <Logo src={experience.company_logo_url} fallback={<Building2 className="h-4 w-4" />} />
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">
                      {experience.title || "Position"}
                      {experience.is_current && <span className="ml-2"><Pill tone="green">current</Pill></span>}
                    </p>
                    <p className="text-gray-600">
                      {[experience.company_name, experience.employment_type].filter(Boolean).join(" · ") || "Company unavailable"}
                    </p>
                    {experience.formatted_period && <p className="text-xs text-gray-500">{experience.formatted_period}</p>}
                    {experience.formatted_location && <p className="text-xs text-gray-500">{experience.formatted_location}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={`Education (${educations.length})`} icon={<GraduationCap className="h-4 w-4 text-gray-400" />}>
          {educations.length === 0 ? (
            <p className="text-gray-500">No education added.</p>
          ) : (
            <ul className="space-y-4">
              {educations.map((education) => (
                <li key={education.id} className="flex gap-3">
                  <Logo src={education.institution_logo_url} fallback={<GraduationCap className="h-4 w-4" />} />
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{education.institution_name || "Institution unavailable"}</p>
                    <p className="text-gray-600">{[education.degree, education.field_study].filter(Boolean).join(" · ") || "—"}</p>
                    {education.formatted_period && <p className="text-xs text-gray-500">{education.formatted_period}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

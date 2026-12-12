"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import RefreshButton from "@/app/(Front-End)/_components/adminDashboard/usermanagement/RefreshButton";
import Pagination from "@/components/reusable/Pagination";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  downloadUsersCsv,
  useGetUsersQuery,
  useSendOnboardingReminderMutation,
} from "@/feature/slice/admin/user-management";
import type {
  User,
  UserSort,
  UserStatus,
} from "@/feature/slice/admin/user-management/userTypes";
import {
  ArrowDownToLine,
  Ban,
  CircleCheck,
  Copy,
  Eye,
  Flag,
  Mail,
  MoreHorizontal,
  Gift,
  RotateCcw,
  SearchIcon,
  SquareArrowOutUpRight,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import RemoveSignupDialog, {
  type RemoveSignupTarget,
} from "./userDetails/RemoveSignupDialog";
import SuspendUserDialog, {
  type SuspendTarget,
} from "./userDetails/SuspendUserDialog";
import {
  GiveFreePlanDialog,
  SwitchToBasicDialog,
  type FreePlanTarget,
  type SwitchOffTarget,
} from "./userDetails/ComplimentaryPlanControl";
import { UserAvatar, adminUserProfileHref } from "./userDetails/UserIdentity";

const PAGE_SIZE = 20;

type TierKey = "all" | "basic" | "premium" | "pro_industry";

const TIERS: {
  key: TierKey;
  label: string;
  countKey?: "basic_users" | "premium_users" | "pro_industry_users";
}[] = [
  { key: "all", label: "All users" },
  { key: "basic", label: "Basic", countKey: "basic_users" },
  { key: "premium", label: "Premium", countKey: "premium_users" },
  {
    key: "pro_industry",
    label: "Industry Pro",
    countKey: "pro_industry_users",
  },
];

const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "deletion_pending", label: "Pending deletion" },
  { value: "incomplete", label: "Incomplete sign-up" },
];

// What a status filter shows, so the admin always knows which list they are in.
const STATUS_CONTEXT: Record<
  Exclude<UserStatus, "all">,
  {
    title: string;
    description: string;
    empty: string;
    emptyHint: string;
    icon: React.ElementType;
    tone: string;
    iconTone: string;
  }
> = {
  active: {
    title: "Active members",
    description: "Members who can sign in and use the network.",
    empty: "No active members",
    emptyHint: "No member matches this view right now.",
    icon: CircleCheck,
    tone: "border-[#B5E6EC] bg-[#EDF8F6] text-[#03606D]",
    iconTone: "bg-white text-[#04A1B7]",
  },
  suspended: {
    title: "Suspended accounts",
    description:
      "These members cannot sign in until an admin reactivates them. Open a row to see the reason.",
    empty: "No suspended accounts",
    emptyHint: "Nobody is suspended right now. Suspended members will show up here.",
    icon: Ban,
    tone: "border-[#FBD8DB] bg-[#FEECEE] text-[#9F1D2B]",
    iconTone: "bg-white text-[#EB3D4D]",
  },
  deletion_pending: {
    title: "Pending deletion",
    description:
      "Members who closed their account. They can restore it by signing in before the deletion date.",
    empty: "No accounts pending deletion",
    emptyHint: "Nobody has closed their account recently.",
    icon: Trash2,
    tone: "border-[#FBD8DB] bg-[#FEECEE] text-[#9F1D2B]",
    iconTone: "bg-white text-[#EB3D4D]",
  },
  incomplete: {
    title: "Incomplete sign-ups",
    description:
      "People who created an account but never finished their profile. They do not appear in the network yet. Send a reminder, or remove fake and abandoned sign-ups.",
    empty: "No incomplete sign-ups",
    emptyHint: "Everyone who signed up has finished their profile.",
    icon: UserPlus,
    tone: "border-amber-200 bg-amber-50 text-amber-900",
    iconTone: "bg-white text-amber-600",
  },
};

const SORT_OPTIONS: { value: UserSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "last_active", label: "Recently active" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

const TIER_LABEL: Record<string, string> = {
  basic: "Basic",
  premium: "Premium",
  pro_industry: "Industry Pro",
  industry: "Industry Pro",
};

const SELECT_CLASS =
  "h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100 cursor-pointer";

const pick = <T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T => (allowed.includes(value as T) ? (value as T) : fallback);

/** "3 hours ago", "2 weeks ago" — enough to judge whether an account is in use. */
export function timeAgo(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return null;
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.345, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ];
  let value = Math.max(seconds, 0);
  for (const [size, unit] of steps) {
    if (value < size) {
      return unit === "second"
        ? "Just now"
        : new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
            -Math.floor(value),
            unit,
          );
    }
    value /= size;
  }
  return null;
}

export function UserStatusLabel({
  user,
}: {
  user: Pick<User, "status" | "is_suspended">;
}) {
  const status =
    user.status === "deletion_pending"
      ? "deletion_pending"
      : user.is_suspended
        ? "suspended"
        : user.status === "incomplete"
          ? "incomplete"
          : "active";
  const config = {
    active: { dot: "bg-emerald-500", label: "Active" },
    suspended: { dot: "bg-red-500", label: "Suspended" },
    deletion_pending: { dot: "bg-gray-400", label: "Pending deletion" },
    incomplete: { dot: "bg-amber-400", label: "Incomplete sign-up" },
  }[status];

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-700">
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
        aria-hidden="true"
      />
      {config.label}
    </span>
  );
}

export default function UsersDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const inspector = useAdminInspector();

  // Filters live in the URL so a view can be shared, bookmarked and restored with Back.
  const status = pick<UserStatus>(
    searchParams.get("status"),
    ["all", "active", "suspended", "deletion_pending", "incomplete"],
    "all",
  );
  // Incomplete sign-ups have no plan yet, so a plan filter would always hide them.
  const tier =
    status === "incomplete"
      ? "all"
      : pick<TierKey>(
          searchParams.get("tier"),
          ["all", "basic", "premium", "pro_industry"],
          "all",
        );
  const sort = pick<UserSort>(
    searchParams.get("sort"),
    ["newest", "oldest", "name_asc", "name_desc", "last_active"],
    "newest",
  );
  const query = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchText, setSearchText] = useState(query);
  // The URL's search as last seen, and the last search this page wrote to the URL.
  const [urlQuery, setUrlQuery] = useState(query);
  const [ownQuery, setOwnQuery] = useState<string | null>(null);
  if (query !== urlQuery) {
    setUrlQuery(query);
    // Only a navigation this page did not make (Back, a link) replaces what is typed;
    // our own debounced update must never wipe text typed since.
    if (query !== ownQuery) setSearchText(query);
  }

  const [suspendTarget, setSuspendTarget] = useState<SuspendTarget | null>(
    null,
  );
  const [removeTarget, setRemoveTarget] = useState<RemoveSignupTarget | null>(
    null,
  );
  const [freePlanTarget, setFreePlanTarget] = useState<FreePlanTarget | null>(
    null,
  );
  const [switchOffTarget, setSwitchOffTarget] =
    useState<SwitchOffTarget | null>(null);
  const [sendReminder, { isLoading: isReminding, originalArgs: remindingId }] =
    useSendOnboardingReminderMutation();
  const [isExporting, setIsExporting] = useState(false);

  const updateParams = (
    changes: Record<string, string | null>,
    resetPage = true,
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([key, value]) => {
      if (
        value === null ||
        value === "" ||
        value === "all" ||
        (key === "sort" && value === "newest")
      )
        params.delete(key);
      else params.set(key, value);
    });
    if (params.get("status") === "incomplete") params.delete("tier");
    if (resetPage) params.delete("page");
    const next = params.toString();
    // A history entry per filter change, so Back returns to the previous view.
    router.push(next ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  // Debounce typing so every keystroke doesn't hit the server.
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === query) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      params.delete("page");
      const next = params.toString();
      setOwnQuery(trimmed);
      router.replace(next ? `${pathname}?${next}` : pathname, {
        scroll: false,
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText, query, searchParams, pathname, router]);

  const { data, currentData, isLoading, isFetching, isError, refetch } = useGetUsersQuery({
    query: {
      type: tier,
      status,
      sort,
      search: query || undefined,
      page,
      per_page: PAGE_SIZE,
    },
  });

  // currentData belongs to the filters on screen; data may still be the previous view's.
  const users = currentData?.data ?? [];
  const summary = data?.summary;
  const total = currentData?.pagination?.total ?? 0;
  const totalPages = currentData?.pagination?.last_page ?? 0;
  const waiting = !currentData && (isLoading || isFetching);

  // A page past the end (after the last row on it was removed, or an old link): go to the last page.
  useEffect(() => {
    if (!currentData || page <= 1 || page <= totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    if (totalPages > 1) params.set("page", String(totalPages));
    else params.delete("page");
    const next = params.toString();
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [currentData, page, totalPages, searchParams, pathname, router]);
  const hasFilters = Boolean(query) || status !== "all";
  const showingIncomplete = status === "incomplete";
  const statusContext = status === "all" ? null : STATUS_CONTEXT[status];
  const columnCount = showingIncomplete ? 7 : 6;

  const handleReminder = async (user: User) => {
    try {
      const result = await sendReminder(user.id).unwrap();
      toast.success(result.message);
    } catch (error) {
      toast.error(
        (error as { data?: { message?: string } })?.data?.message ||
          "Could not send the reminder.",
      );
    }
  };

  const tierCount = (item: (typeof TIERS)[number]) =>
    item.countKey ? summary?.[item.countKey] : summary?.total_users;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await downloadUsersCsv({
        type: tier,
        status,
        sort,
        search: query || undefined,
      });
      if (result.limit > 0 && result.total > result.limit) {
        toast(
          `Exported the first ${result.limit.toLocaleString()} of ${result.total.toLocaleString()} users. Narrow the filters to export the rest.`,
          { icon: "ℹ️", duration: 7000 },
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  };

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success("Email copied.");
    } catch {
      toast.error("Could not copy the email address.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Users</h1>
          <p className="mt-1 text-sm text-gray-500">
            Every member account. Open a row for a quick look, or the full
            record for history and actions.
          </p>
        </div>
        <div className="flex items-center gap-2">
        <RefreshButton
          onRefresh={() => refetch()}
          refreshing={isFetching}
          label="Refresh users"
        />
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting || total === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <ArrowDownToLine className="h-4 w-4" />
          {isExporting
            ? "Preparing…"
            : `Export ${total > 0 ? total.toLocaleString() : ""} as CSV`}
        </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        {/* Plan tabs, plus incomplete sign-ups kept visible on the right so they are never missed. */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 pl-4 pr-3">
          <div
            className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Plan"
          >
            {TIERS.map((item) => {
              const active = !showingIncomplete && tier === item.key;
              const count = tierCount(item);
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() =>
                    updateParams({
                      tier: item.key,
                      ...(showingIncomplete ? { status: null } : {}),
                    })
                  }
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm transition cursor-pointer ${
                    active
                      ? "border-primaryColor font-semibold text-primaryColor"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {item.label}
                  {typeof count === "number" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? "bg-[#D3F4EF] text-primaryColor"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {count.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(summary?.incomplete_users ?? 0) > 0 || showingIncomplete ? (
            <button
              type="button"
              aria-pressed={showingIncomplete}
              onClick={() =>
                updateParams({ status: showingIncomplete ? null : "incomplete" })
              }
              title={
                showingIncomplete
                  ? "Back to members"
                  : "Accounts that never finished their profile"
              }
              className={`flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition cursor-pointer ${
                showingIncomplete
                  ? "border-amber-500 bg-amber-500 text-white shadow-sm"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-300 hover:bg-amber-100"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Incomplete sign-ups
              <span
                className={`min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-bold ${
                  showingIncomplete
                    ? "bg-white text-amber-700"
                    : "bg-amber-500 text-white"
                }`}
              >
                {(summary?.incomplete_users ?? 0).toLocaleString()}
              </span>
              {showingIncomplete && <X className="h-3.5 w-3.5" />}
            </button>
          ) : null}
        </div>

        {statusContext && (
          <div
            className={`flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center ${statusContext.tone}`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-2xs ${statusContext.iconTone}`}
              >
                <statusContext.icon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {statusContext.title}
                  {!isFetching && (
                    <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold tabular-nums">
                      {total.toLocaleString()}
                    </span>
                  )}
                  {tier !== "all" && (
                    <span className="ml-2 text-xs font-normal opacity-80">
                      in {TIERS.find((item) => item.key === tier)?.label}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs opacity-80">{statusContext.description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateParams({ status: null })}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg border border-current/20 bg-white px-3 text-xs font-semibold transition hover:bg-white/70 sm:self-center cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Show all users
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col gap-2 border-b border-gray-200 p-3 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search users</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search by name, email, username or phone"
              maxLength={100}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
            {searchText && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchText("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
          <div className="grid grid-cols-2 gap-2 lg:flex">
            <select
              aria-label="Status"
              value={status}
              onChange={(event) => updateParams({ status: event.target.value })}
              className={SELECT_CLASS}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                  {option.value === "suspended" && summary
                    ? ` (${summary.suspended_users})`
                    : ""}
                  {option.value === "deletion_pending" &&
                  summary?.deletion_pending_users !== undefined
                    ? ` (${summary.deletion_pending_users})`
                    : ""}
                  {option.value === "incomplete" &&
                  summary?.incomplete_users !== undefined
                    ? ` (${summary.incomplete_users})`
                    : ""}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort"
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value })}
              className={SELECT_CLASS}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>Could not load users.</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="font-semibold underline cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        {/* Table */}
        <div
          className={`overflow-x-auto transition-opacity ${isFetching && currentData ? "opacity-60" : ""}`}
        >
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50/60 text-xs font-medium text-gray-500">
              {showingIncomplete ? (
                <tr>
                  <th className="px-4 py-2.5 font-medium">Sign-up</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Signed up with</th>
                  <th className="px-4 py-2.5 font-medium">Signed up</th>
                  <th className="px-4 py-2.5 font-medium">Last sign-in</th>
                  <th className="px-4 py-2.5 font-medium">Last reminder</th>
                  <th className="px-4 py-2.5 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-2.5 font-medium">User</th>
                  <th className="px-4 py-2.5 font-medium">Plan</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Last sign-in</th>
                  <th className="px-4 py-2.5 font-medium">Joined</th>
                  <th className="px-4 py-2.5 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {waiting ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <tr key={index}>
                    <td colSpan={columnCount} className="px-4 py-3">
                      <div className="h-9 animate-pulse rounded-md bg-gray-100" />
                    </td>
                  </tr>
                ))
              ) : !currentData && isError ? (
                <tr>
                  <td colSpan={columnCount} className="px-4 py-14 text-center text-sm text-[#777980]">
                    The list could not be loaded. Use Try again above.
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="px-4 py-14 text-center">
                    {(() => {
                      const EmptyIcon = statusContext?.icon ?? Users;
                      const title = query
                        ? `No results for “${query}”`
                        : (statusContext?.empty ?? "No users found");
                      const hint = query
                        ? statusContext
                          ? `Nobody in ${statusContext.title.toLowerCase()} matches this search.`
                          : "Try a different name, email or username."
                        : (statusContext?.emptyHint ??
                          "Members appear here once they finish signing up.");
                      return (
                        <>
                          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF8F6] text-[#04A1B7]">
                            <EmptyIcon className="h-6 w-6" />
                          </span>
                          <p className="mt-3 text-sm font-semibold text-headerColor">
                            {title}
                          </p>
                          <p className="mt-1 text-xs text-[#777980]">{hint}</p>
                        </>
                      );
                    })()}
                    {hasFilters && (
                      <div className="mt-4 flex items-center justify-center gap-2">
                        {query && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchText("");
                              setOwnQuery("");
                              updateParams({ q: null });
                            }}
                            className="h-8 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                          >
                            Clear search
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSearchText("");
                            setOwnQuery("");
                            updateParams({ q: null, status: null });
                          }}
                          className="h-8 rounded-lg bg-[#04A1B7] px-3 text-xs font-semibold text-white transition hover:bg-[#038A9D] cursor-pointer"
                        >
                          Show all users
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : showingIncomplete ? (
                users.map((user) => {
                  const reminded = timeAgo(user.last_reminded_at);
                  const signedIn = timeAgo(user.last_active_at);
                  const sending = isReminding && remindingId === user.id;
                  return (
                    <tr
                      key={user.id}
                      onClick={() => inspector.openUser(user.id)}
                      className="cursor-pointer transition hover:bg-gray-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar user={user} size={32} />
                          <div className="min-w-0">
                            <p className="max-w-[16rem] truncate font-medium text-gray-900">
                              {user.first_name || user.last_name
                                ? user.full_name
                                : "No name yet"}
                            </p>
                            <p className="max-w-[18rem] truncate text-xs text-gray-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${user.email_verified ? "bg-emerald-500" : "bg-gray-300"}`}
                            aria-hidden="true"
                          />
                          {user.email_verified ? "Verified" : "Not verified"}
                        </span>
                        {user.is_suspended && (
                          <p className="text-xs text-red-600">Suspended</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-600">
                        {user.signup_method || "email"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {user.joined_at || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {signedIn ?? (
                          <span className="text-gray-400">Never</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {reminded ?? (
                          <span className="text-gray-400">Never</span>
                        )}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Actions for ${user.email}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              disabled={sending || user.is_suspended}
                              onSelect={() => handleReminder(user)}
                            >
                              <Mail className="h-4 w-4" />{" "}
                              {sending ? "Sending…" : "Send reminder email"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => copyEmail(user.email)}
                            >
                              <Copy className="h-4 w-4" /> Copy email
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => inspector.openUser(user.id)}
                            >
                              <Eye className="h-4 w-4" /> Quick view
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() =>
                                setSuspendTarget({
                                  id: user.id,
                                  full_name: user.email,
                                  is_suspended: user.is_suspended,
                                })
                              }
                            >
                              {user.is_suspended ? (
                                <RotateCcw className="h-4 w-4" />
                              ) : (
                                <Ban className="h-4 w-4" />
                              )}
                              {user.is_suspended
                                ? "Reactivate account"
                                : "Suspend account"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                setRemoveTarget({
                                  id: user.id,
                                  email: user.email,
                                })
                              }
                              className="text-red-600 focus:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" /> Remove sign-up
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              ) : (
                users.map((user) => {
                  const isPendingDeletion = user.status === "deletion_pending";
                  const openReports = user.open_reports_against ?? 0;
                  const lastActive = timeAgo(user.last_active_at);
                  const tierLabel = TIER_LABEL[user.tier] ?? "Basic";
                  // Free plans go to members without a paid plan; a paid plan is billed and left alone.
                  const complimentarySubId = user.plan?.is_complimentary
                    ? user.plan.subscription_id
                    : undefined;
                  const canGiveFreePlan =
                    !user.plan && !user.is_suspended && !isPendingDeletion;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => inspector.openUser(user.id)}
                      className="cursor-pointer transition hover:bg-gray-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar user={user} size={36} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={adminUserProfileHref(user.id)}
                                onClick={(event) => event.stopPropagation()}
                                className="max-w-[16rem] truncate font-medium text-gray-900 hover:underline"
                              >
                                {user.full_name}
                              </Link>
                              {openReports > 0 && (
                                <Link
                                  href={adminUserProfileHref(user.id, "safety")}
                                  onClick={(event) => event.stopPropagation()}
                                  title={`${openReports} open ${openReports === 1 ? "report" : "reports"} against this member`}
                                  className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 text-[11px] font-medium leading-5 text-amber-800"
                                >
                                  <Flag className="h-3 w-3" />
                                  {openReports}
                                </Link>
                              )}
                            </div>
                            <p className="max-w-[18rem] truncate text-xs text-gray-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="whitespace-nowrap text-gray-800">
                          {tierLabel}
                        </p>
                        {(user.company?.name ||
                          (user.plan?.name &&
                            user.plan.name !== tierLabel)) && (
                          <p className="max-w-[12rem] truncate text-xs text-gray-500">
                            {user.company?.name || user.plan?.name}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <UserStatusLabel user={user} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {lastActive ?? (
                          <span className="text-gray-400">Never</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {user.joined_at || "—"}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Actions for ${user.full_name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onSelect={() => inspector.openUser(user.id)}
                            >
                              <Eye className="h-4 w-4" /> Quick view
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={adminUserProfileHref(user.id)}>
                                <SquareArrowOutUpRight className="h-4 w-4" />{" "}
                                Open full record
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => copyEmail(user.email)}
                            >
                              <Copy className="h-4 w-4" /> Copy email
                            </DropdownMenuItem>
                            {canGiveFreePlan && (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setFreePlanTarget({
                                    id: user.id,
                                    full_name: user.full_name,
                                  })
                                }
                              >
                                <Gift className="h-4 w-4" /> Give a free plan
                              </DropdownMenuItem>
                            )}
                            {complimentarySubId && (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setSwitchOffTarget({
                                    userId: user.id,
                                    subscriptionId: complimentarySubId,
                                    full_name: user.full_name,
                                    plan_name: user.plan?.name,
                                  })
                                }
                              >
                                <Gift className="h-4 w-4" /> Switch back to
                                Basic
                              </DropdownMenuItem>
                            )}
                            {!isPendingDeletion && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setSuspendTarget({
                                      id: user.id,
                                      full_name: user.full_name,
                                      is_suspended: user.is_suspended,
                                    })
                                  }
                                  className={
                                    user.is_suspended
                                      ? ""
                                      : "text-red-600 focus:text-red-700"
                                  }
                                >
                                  {user.is_suspended ? (
                                    <RotateCcw className="h-4 w-4" />
                                  ) : (
                                    <Ban className="h-4 w-4" />
                                  )}
                                  {user.is_suspended
                                    ? "Reactivate account"
                                    : "Suspend account"}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <div className="border-t border-gray-200 px-4 py-3">
            <Pagination
              page={currentData?.pagination?.current_page || page}
              pageSize={currentData?.pagination?.per_page || PAGE_SIZE}
              total={total}
              totalPages={totalPages}
              onPageChange={(next) =>
                updateParams({ page: next > 1 ? String(next) : null }, false)
              }
            />
          </div>
        )}
      </div>

      <SuspendUserDialog
        user={suspendTarget}
        onClose={() => setSuspendTarget(null)}
      />
      <RemoveSignupDialog
        target={removeTarget}
        onClose={() => setRemoveTarget(null)}
      />
      <GiveFreePlanDialog
        user={freePlanTarget}
        onClose={() => setFreePlanTarget(null)}
      />
      <SwitchToBasicDialog
        target={switchOffTarget}
        onClose={() => setSwitchOffTarget(null)}
      />
    </div>
  );
}

"use client";

import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetProfileViewersQuery } from "@/feature/slice/user/userSlice";
import dayjs from "@/lib/dayjs";
import { ProfileViewerType } from "@/lib/type";
import emptyImage from "@/public/empty_user.jpg";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LuEye, LuEyeOff, LuLock } from "react-icons/lu";
import ProfileViewersTrendChart from "./ProfileViewersTrendChart";
import ProfileViewersUpsell, {
  PROFILE_VIEWERS_PLAN_HREF,
} from "./ProfileViewersUpsell";

const PER_PAGE = 20;

function AnonymousViewerRow({ viewer }: { viewer: ProfileViewerType }) {
  return (
    <li className="flex items-center gap-3 border-b border-borderColor px-4 py-4 last:border-b-0">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bgColor text-grayColor1">
        <LuEyeOff className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold leading-[1.3] text-headerColor">
          {viewer.name}
        </p>
        <p className="line-clamp-1 text-sm text-descriptionColor">
          {viewer.title ||
            (viewer.mode === "private"
              ? "This member views profiles in private mode"
              : "This member shows only their headline")}
        </p>
        <p className="mt-0.5 text-xs text-grayColor1">
          Viewed {viewer.viewed_at ? dayjs(viewer.viewed_at).fromNow() : ""}
        </p>
      </div>
    </li>
  );
}

function ViewerRow({ viewer }: { viewer: ProfileViewerType }) {
  // Some members have no username yet; their profile opens by id, like everywhere else.
  const profileId = viewer.username || viewer.id;
  if (viewer.is_anonymous || !profileId) {
    return <AnonymousViewerRow viewer={viewer} />;
  }

  return (
    <li className="border-b border-borderColor last:border-b-0">
      <Link
        href={`/mu/profile/${profileId}`}
        className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-bgColor"
      >
        <Image
          src={viewer.profile_image_url || emptyImage}
          alt={viewer.name}
          width={96}
          height={96}
          className="h-12 w-12 shrink-0 rounded-full object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1 text-base font-semibold leading-[1.3] text-headerColor">
            <span className="truncate">{viewer.name}</span>
            <VerifiedBadge
              show={viewer.has_verified_badge}
              className="h-3.5 w-3.5"
            />
          </p>
          {viewer.title && (
            <p className="line-clamp-1 text-sm text-descriptionColor">
              {viewer.title}
            </p>
          )}
          <p className="mt-0.5 text-xs text-grayColor1">
            Viewed {viewer.viewed_at ? dayjs(viewer.viewed_at).fromNow() : ""}
            {viewer.is_connected ? " · Connection" : ""}
          </p>
        </div>
      </Link>
    </li>
  );
}

const ALL_PERIODS = [7, 30, 90];
const SETTINGS_HREF = "/mu/settings/general";

/**
 * Past 7 / 30 / 90 days. A member without profile insights has 7 days only; the
 * other two are shown locked and lead to the plans.
 */
function PeriodPicker({
  value,
  options,
  onChange,
}: {
  value: number;
  options: number[];
  onChange: (days: number) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Period"
      className="inline-flex rounded-full border border-borderColor p-0.5"
    >
      {ALL_PERIODS.map((days) => {
        const label = `${days} days`;
        const active = days === value;
        const className =
          "flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium transition-colors";

        if (!options.includes(days)) {
          return (
            <Link
              key={days}
              href={PROFILE_VIEWERS_PLAN_HREF}
              title="Upgrade your plan to see 30 and 90 days"
              className={`${className} text-grayColor1 hover:bg-bgColor`}
            >
              <LuLock className="h-3.5 w-3.5" />
              {label}
            </Link>
          );
        }

        return (
          <button
            key={days}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(days)}
            className={`${className} cursor-pointer ${
              active
                ? "bg-primaryColor text-white"
                : "text-descriptionColor hover:bg-bgColor hover:text-headerColor"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full bg-gray-200" />
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40 bg-gray-200" />
            <Skeleton className="h-3 w-56 bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProfileViewersList() {
  const [page, setPage] = useState(1);
  // Unset until the member picks one: the server then uses their longest period.
  const [days, setDays] = useState<number>();
  const { data, isLoading, isFetching, isError } = useGetProfileViewersQuery(
    {
      page,
      per_page: PER_PAGE,
      days,
    },
    // Always fresh when opened (e.g. from a "viewed your profile" notification).
    { refetchOnMountOrArgChange: true },
  );

  if (isLoading) {
    return <ListSkeleton />;
  }

  if (isError || !data?.data) {
    return (
      <p className="rounded-md border border-dashed border-borderColor py-10 text-center text-sm text-descriptionColor">
        Could not load your profile viewers. Please try again.
      </p>
    );
  }

  const {
    total_viewers: total,
    period_days: periodDays,
    can_view_viewers: canSee,
    viewers,
    has_more: hasMore,
    viewing_mode: viewingMode,
    trend,
    period_options: periodOptions = [periodDays],
  } = data.data;

  const choosePeriod = (next: number) => {
    setPage(1);
    setDays(next);
  };
  const showChart = total > 0 && !!trend && trend.points.length > 0;
  const periodPicker = (
    <PeriodPicker
      // The choice shows at once; the numbers follow when they arrive.
      value={days ?? periodDays}
      options={periodOptions}
      onChange={choosePeriod}
    />
  );
  // Another period is loading: keep the old numbers, dimmed.
  const switching = isFetching && page === 1;

  return (
    <div className="space-y-4">
      {viewingMode !== "full" && (
        <p className="flex items-start gap-2 rounded-md bg-bgColor px-4 py-3 text-sm text-descriptionColor">
          <LuEyeOff className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {viewingMode === "private"
              ? "You're browsing in private mode, so people you view see you as an anonymous member."
              : "People you view see only your headline, not your name."}{" "}
            <Link
              href={SETTINGS_HREF}
              className="font-semibold text-primaryColor hover:underline"
            >
              Change in Settings
            </Link>
          </span>
        </p>
      )}
      <div
        className={`space-y-4 transition-opacity ${switching ? "opacity-60" : ""}`}
        aria-busy={switching}
      >
        {/* One summary card: the total and the period picker on top, the chart under them. */}
        <section className="rounded-md border border-borderColor">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lightGreenColor/40 text-primaryColor">
                <LuEye className="h-6 w-6" />
              </span>
              <div>
                <p className="text-2xl font-semibold leading-tight text-headerColor">
                  {total.toLocaleString("en-US")}
                </p>
                <p className="text-sm text-descriptionColor">
                  {total === 1 ? "Profile viewer" : "Profile viewers"} in the
                  past {periodDays} days
                </p>
              </div>
            </div>
            {periodPicker}
          </div>

          {showChart && trend && (
            <div className="border-t border-borderColor p-4">
              <ProfileViewersTrendChart
                unit={trend.unit}
                points={trend.points}
                periodDays={periodDays}
              />
            </div>
          )}
        </section>

        {total === 0 && (
          <p className="rounded-md border border-dashed border-borderColor px-4 py-10 text-center text-sm text-descriptionColor">
            No one has viewed your profile in the past {periodDays} days yet.
            Members who open your profile will show up here.
          </p>
        )}

        {total > 0 && !canSee && (
          <ProfileViewersUpsell total={total} periodDays={periodDays} />
        )}

        {total > 0 && canSee && (
          <>
            <ul className="overflow-hidden rounded-md border border-borderColor">
              {viewers.map((viewer) => (
                <ViewerRow key={viewer.key} viewer={viewer} />
              ))}
            </ul>
            {hasMore && (
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={() => setPage((current) => current + 1)}
                  className="cursor-pointer rounded-full border border-borderColor px-5 py-1.5 text-sm font-semibold text-headerColor transition-colors hover:bg-bgColor disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isFetching ? "Loading..." : "Show more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

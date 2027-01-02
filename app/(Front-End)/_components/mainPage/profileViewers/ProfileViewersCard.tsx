"use client";

import { useGetProfileViewersQuery } from "@/feature/slice/user/userSlice";
import emptyImage from "@/public/empty_user.jpg";
import Image from "next/image";
import Link from "next/link";
import { LuChevronRight, LuEye, LuLock, LuUsers } from "react-icons/lu";

/**
 * LinkedIn-style "Analytics · Private to you" block on the member's own profile.
 */
export default function ProfileViewersCard() {
  const { data, isLoading, isError } = useGetProfileViewersQuery(
    {
      page: 1,
      per_page: 3,
    },
    // Always fresh when opened (e.g. from a "viewed your profile" notification).
    { refetchOnMountOrArgChange: true },
  );

  if (isLoading || isError || !data?.data) {
    return null;
  }

  const {
    total_viewers: total,
    period_days: periodDays,
    can_view_viewers: canSee,
    viewers,
  } = data.data;

  return (
    <section className="py-5 border-b border-borderColor">
      <h2 className="text-lg md:text-xl font-semibold text-headerColor">
        Analytics
      </h2>
      <p className="mt-0.5 flex items-center gap-1 text-sm text-descriptionColor">
        <LuEye className="h-4 w-4" /> Private to you
      </p>

      <Link
        href="/mu/profile-viewers"
        className="mt-3 flex items-center gap-4 rounded-md border border-borderColor p-4 transition-colors hover:bg-bgColor"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lightGreenColor/40 text-primaryColor">
          <LuUsers className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-headerColor">
            {total.toLocaleString("en-US")}{" "}
            {total === 1 ? "profile viewer" : "profile viewers"}
          </span>
          <span className="block text-sm text-descriptionColor">
            {canSee
              ? "See who's viewed your profile"
              : "Discover who's viewed your profile"}{" "}
            in the past {periodDays} days.
          </span>
        </span>

        {canSee && viewers.length > 0 && (
          <span className="hidden sm:flex -space-x-2">
            {viewers.slice(0, 3).map((viewer) => (
              <Image
                key={viewer.key}
                src={viewer.profile_image_url || emptyImage}
                alt={viewer.name}
                width={64}
                height={64}
                className="h-8 w-8 rounded-full border-2 border-white object-cover"
              />
            ))}
          </span>
        )}
        {!canSee && total > 0 && (
          <span className="hidden sm:flex items-center gap-1 rounded-full bg-lightGreenColor/40 px-2.5 py-1 text-xs font-semibold text-primaryColor">
            <LuLock className="h-3.5 w-3.5" /> Premium
          </span>
        )}
        <LuChevronRight className="h-5 w-5 shrink-0 text-grayColor1" />
      </Link>
    </section>
  );
}

"use client";

import ProfileUserSkleton from "@/components/reusable/All Skleton/ProfileUserSkleton";
import { useGetMyConnectionSuggestionsQuery } from "@/feature/slice/connect/connectSlice";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import ProfileUserConnectCard from "./ProfileUserConnectCard";

function ProfileSidebar() {
  const { data, isLoading } = useGetMyConnectionSuggestionsQuery(
    "my-connection-suggestions",
  );
  const peopleYouMayKnow = data?.data?.slice(0, 6);

  return (
    <aside className="w-full bg-white pb-3">
      <div>
        <div className="border-b border-borderColor pb-3">
          <h3 className="text-base md:text-lg font-semibold leading-[120%] text-headerColor">
            People you may know
          </h3>
        </div>

        <div>
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => (
                <ProfileUserSkleton key={`skeleton-${i}`} />
              ))
            : peopleYouMayKnow?.map(
                (
                  profile: {
                    id?: number;
                    [key: string]: unknown;
                  },
                  index: number,
                ) => (
                  <ProfileUserConnectCard
                    key={profile?.id || `profile-${index}`}
                    profile={profile}
                  />
                ),
              )}
        </div>

        <div className="pt-3 text-center">
          <Link
            href="/mu/my-network/connection-requests"
            className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-descriptionColor hover:text-primaryColor transition-colors"
          >
            <span>Show all</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}

export default ProfileSidebar;

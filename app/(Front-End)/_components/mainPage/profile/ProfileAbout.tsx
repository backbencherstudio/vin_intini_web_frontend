"use client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
} from "@/feature/slice/user/userSlice";
import { EditeIcon, PencileIcon } from "@/public/svgIcons/Icons";
import { useState } from "react";
import ProfileAboutUpdateForm from "./ProfileAboutUpdateForm";

function ProfileAbout({ userId }: { userId?: string }) {
  const [isNotify, setIsNotify] = useState(false);

  const profileQuery = useGetProfileByIdQuery(userId ?? "", {
    skip: !userId,
  });
  const myProfileQuery = useGetMyProfileQuery("profile", {
    skip: Boolean(userId),
  });
  const { data, isLoading } = userId ? profileQuery : myProfileQuery;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="w-full h-4 bg-gray-200" />
        <Skeleton className="w-full h-4 bg-gray-200" />
        <Skeleton className="w-full h-4 bg-gray-200" />
      </div>
    );
  }
  const interests: string[] = Array.isArray(data?.data?.interests)
    ? data.data.interests.filter(Boolean)
    : [];

  return (
    <div className="pb-4 border-b border-borderColor">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg md:text-xl font-semibold ">About</h2>

        {data?.data?.is_own_profile && (
          <button
            aria-label="notify-open"
            onClick={() => setIsNotify(true)}
            className="cursor-pointer"
          >
            <PencileIcon />
          </button>
        )}
      </div>
      <p className="text-base text-descriptionColor leading-[150%]">
        {data?.data?.about ||
          data?.user?.profile?.about ||
          "No about information available."}
      </p>

      {interests.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-descriptionColor/80">
            Fields of Interest
          </p>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => (
              <span
                key={interest}
                className="rounded-full border border-borderColor bg-[#F9FAFB] px-3 py-1 text-xs font-medium text-headerColor"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}

      {isNotify && (
        <ProfileAboutUpdateForm
          open={isNotify}
          setOpen={setIsNotify}
          initialAbout={
            data?.data?.about ||
            data?.user?.profile?.about ||
            ""
          }
        />
      )}
    </div>
  );
}

export default ProfileAbout;

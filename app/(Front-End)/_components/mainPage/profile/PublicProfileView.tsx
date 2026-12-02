"use client";

import ProfileHeroSkeleton from "@/components/reusable/All Skleton/ProfileHeroSkeleton";
import ProfileUserSkleton from "@/components/reusable/All Skleton/ProfileUserSkleton";
import { useGetProfileByIdQuery } from "@/feature/slice/user/userSlice";
import ProfileHeroSection from "./ProfileHeroSection";
import ProfileLockedContent from "./ProfileLockedContent";
import ProfileNotFoundState from "./ProfileNotFoundState";

export default function PublicProfileView({ userId }: { userId: string }) {
  const { data, isLoading, isError } = useGetProfileByIdQuery(userId, {
    skip: !userId,
  });

  if (isLoading && !isError) {
    return (
      <div className="space-y-6">
        <ProfileHeroSkeleton />
        <ProfileUserSkleton />
      </div>
    );
  }

  if (isError || !data?.data) {
    return <ProfileNotFoundState />;
  }

  return (
    <div className="space-y-6">
      <ProfileHeroSection userId={userId} />
      <ProfileLockedContent userId={userId} />
    </div>
  );
}

"use client";

import ProfileHeroSkeleton from "@/components/reusable/All Skleton/ProfileHeroSkeleton";
import ProfileUserSkleton from "@/components/reusable/All Skleton/ProfileUserSkleton";
import {
  useGetProfileByIdQuery,
  useRecordProfileViewMutation,
} from "@/feature/slice/user/userSlice";
import { useEffect, useRef } from "react";
import ProfileHeroSection from "./ProfileHeroSection";
import ProfileLockedContent from "./ProfileLockedContent";
import ProfileNotFoundState from "./ProfileNotFoundState";

export default function PublicProfileView({ userId }: { userId: string }) {
  const { data, isLoading, isError } = useGetProfileByIdQuery(userId, {
    skip: !userId,
  });
  const [recordProfileView] = useRecordProfileViewMutation();
  const recordedFor = useRef<string | null>(null);
  // Members without a username yet are addressed by id, as in profile links.
  const profileKey: string | undefined =
    data?.data?.username || (data?.data?.id ? String(data.data.id) : undefined);
  const isOwnProfile = Boolean(data?.data?.is_own_profile);

  // Count a visit only when this page actually opens someone else's profile,
  // once per profile; the server also merges repeat visits on the same day.
  useEffect(() => {
    if (!profileKey || isOwnProfile || recordedFor.current === profileKey) {
      return;
    }
    recordedFor.current = profileKey;
    recordProfileView(profileKey).catch(() => undefined);
  }, [profileKey, isOwnProfile, recordProfileView]);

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

"use client";
import ProfileUserSkleton from "@/components/reusable/All Skleton/ProfileUserSkleton";
import { useGetProfileByIdQuery } from "@/feature/slice/user/userSlice";
import ProfileEducationList from "./Education/ProfileEducationList";
import ProfileAbout from "./ProfileAbout";
import ProfileFocusAreasCard from "./ProfileFocusAreasCard";
import ProfileLockDesign from "./ProfileLockDesign";
import ProfilePostList from "./ProfilePostList";
import ProfileSkillsCard from "./ProfileSkillsCard";
import ProfileExpreance from "./expreance/ProfileExpreance";
import ProfileViewersCard from "../profileViewers/ProfileViewersCard";

function ProfileLockedContent({ userId }: { userId: string }) {
  const { data, isLoading, isError } = useGetProfileByIdQuery(userId, {
    skip: !userId,
  });
  const isPrivate = data?.data?.is_private_profile;
  const isOwn = data?.is_own_profile || data?.data?.is_own_profile;

  if (isLoading && !isError) {
    return <ProfileUserSkleton />;
  }

  if (isError || !data?.data) {
    return null;
  }

  if (isPrivate && !isOwn) {
    return <ProfileLockDesign />;
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {isOwn && <ProfileViewersCard />}
      <ProfileAbout userId={userId} />
      <ProfilePostList />
      <ProfileExpreance userId={userId} />
      <ProfileEducationList userId={userId} />
      <ProfileSkillsCard userId={userId} />
      <ProfileFocusAreasCard userId={userId} />
    </div>
  );
}

export default ProfileLockedContent;
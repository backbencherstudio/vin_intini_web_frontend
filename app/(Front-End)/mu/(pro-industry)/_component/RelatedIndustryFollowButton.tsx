"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import { useFollowIndustryMutation } from "@/feature/slice/jobs/industrySlice";
import { cn } from "@/lib/utils";
import { PlusUserIcon, UserMinusIcon } from "@/public/svgIcons/Icons";
import toast from "react-hot-toast";

type RelatedIndustryFollowButtonProps = {
  industryId: string | number;
  initialFollowing?: boolean;
  className?: string;
};

export default function RelatedIndustryFollowButton({
  industryId,
  initialFollowing,
  className,
}: RelatedIndustryFollowButtonProps) {
  const [followIndustry, { isLoading }] = useFollowIndustryMutation();

  const handleFollow = async () => {
    if (isLoading) return;

    try {
      const res: any = await followIndustry({ id: industryId }).unwrap();

      toast.success(
        res?.message ||
          (initialFollowing
            ? "Unfollowed company."
            : "Following industry successfully!"),
      );
    } catch (error: any) {
      toast.error(
        error?.data?.message || "Failed to follow industry. Please try again.",
      );
    }
  };

  return (
    <ButtonReuseable
      type="button"
      aria-label="follow-industry"
      title={
        initialFollowing
          ? "Unfollow"
          : isLoading
            ? "Following..."
            : "Follow"
      }
      onClick={handleFollow}
      disabled={isLoading}
      icon={
        initialFollowing ? (
          <UserMinusIcon className="h-4 w-4 shrink-0" />
        ) : (
          <PlusUserIcon className="h-4 w-4 shrink-0" />
        )
      }
      className={cn(
        "mt-3 flex px-4 w-full items-center justify-center bg-primaryColor py-2!",
        className,
      )}
    />
  );
}

"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import {
  useFollowUserMutation,
  useUnfollowUserMutation,
} from "@/feature/slice/connect/followSlice";
import { Check, Loader, Plus } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import UserUnfollowDialog from "../network/UserUnfollowDialog";

type FollowToggleButtonProps = {
  userId?: number;
  userName?: string;
  /** Whether the viewer follows this member right now, as the list reported it. */
  isFollowing: boolean;
  /** Label while not following: "Follow back" on the Followers tab, "Follow" elsewhere. */
  followLabel?: string;
};

/**
 * LinkedIn-style follow control: "Following" while you follow (asks before it
 * unfollows), and a follow button otherwise. The row stays put after a change,
 * so an accidental unfollow can be undone right there.
 */
export default function FollowToggleButton({
  userId,
  userName,
  isFollowing,
  followLabel = "Follow",
}: FollowToggleButtonProps) {
  // null until the viewer acts here; then their latest choice wins over the list's flag.
  const [followingOverride, setFollowingOverride] = useState<boolean | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [followUser, { isLoading: isFollowPending }] = useFollowUserMutation();
  const [unfollowUser, { isLoading: isUnfollowPending }] =
    useUnfollowUserMutation();

  const following = followingOverride ?? isFollowing;

  const handleFollow = async () => {
    if (!userId) return;
    try {
      const result = await followUser({ userId }).unwrap();
      setFollowingOverride(true);
      toast.success(result?.message || "Followed successfully.");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to follow user.");
    }
  };

  const handleUnfollow = async () => {
    if (!userId) return;
    try {
      const result = await unfollowUser({ userId }).unwrap();
      setFollowingOverride(false);
      setConfirmOpen(false);
      toast.success(result?.message || "Unfollowed successfully.");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to unfollow user.");
    }
  };

  if (following) {
    return (
      <>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-borderColor bg-white px-4 py-1.5 text-sm font-semibold text-descriptionColor transition-colors hover:border-redColor/40 hover:bg-red-50 hover:text-redColor cursor-pointer"
          aria-label={`Following${userName ? ` ${userName}` : ""}. Select to unfollow.`}
        >
          <Check className="h-4 w-4" />
          Following
        </button>
        {confirmOpen && (
          <UserUnfollowDialog
            open={confirmOpen}
            setOpen={setConfirmOpen}
            userName={userName}
            onConfirm={handleUnfollow}
            isLoading={isUnfollowPending}
          />
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={handleFollow}
      disabled={isFollowPending}
      className={`${BUTTON_STYLES.primary} inline-flex items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {isFollowPending ? (
        <Loader className="h-4 w-4 animate-spin" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
      {followLabel}
    </button>
  );
}

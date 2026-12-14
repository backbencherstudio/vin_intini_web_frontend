"use client";
import ButtonReuseable from "@/components/reusable/CustomButton";
import ReportDialog from "@/components/reusable/ReportDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useRemoveRequestMutation,
  useRequestAcceptMutation,
  useSendRequestMutation,
} from "@/feature/slice/connect/connectSlice";
import {
  useFollowUserMutation,
  useUnfollowUserMutation,
} from "@/feature/slice/connect/followSlice";
import {
  useBlockUserMutation,
  useStartConversationMutation,
} from "@/feature/slice/message/messageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import {
  CrossUserIcon,
  FollowUserIcon,
  MessageIcon,
  PlusUserIcon,
  UnfollowUserIcon,
} from "@/public/svgIcons/Icons";
import { Ban, ChevronDown, Clock, Flag, MoreVertical } from "lucide-react";
import WithdrawInvitationDialog from "../network/WithdrawInvitationDialog";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { MdDone } from "react-icons/md";

function ProfileConnectionAction({ profileData, userId }: any) {
  const { data: myProfile } = useGetUserProfileQuery("profile");
  // Direct messaging to members you are not connected with is paid: Premium, Industry Pro
  // or a company page owner. Basic members message their connections only.
  const canDirectMessage = Boolean(
    myProfile?.subscription?.is_subscribed ||
      myProfile?.industry?.has_company ||
      myProfile?.industry?.company?.id,
  );

  const [startConversation, { isLoading: isStartingConversation }] =
    useStartConversationMutation();
  const [blockUser, { isLoading: isBlockingUser }] = useBlockUserMutation();
  const [reportOpen, setReportOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const router = useRouter();
  const [sendRequest, { isLoading }] = useSendRequestMutation();
  const [removeConnection, { isLoading: isRemovingConnection }] =
    useRemoveRequestMutation();
  const [requestAccept, { isLoading: isAcceptingRequest }] =
    useRequestAcceptMutation();
  const [followUser] = useFollowUserMutation();
  const [unfollowUser] = useUnfollowUserMutation();
  const [requestSentId, setRequestSentId] = useState();

  // Optimistic follow status to prevent UI flickering or stale state
  const [localIsFollowing, setLocalIsFollowing] = useState<boolean | null>(null);

  const isFollowing =
    localIsFollowing !== null
      ? localIsFollowing
      : Boolean(profileData?.connection_status?.is_following);

  useEffect(() => {
    if (profileData?.connection_status?.is_following !== undefined) {
      setLocalIsFollowing(Boolean(profileData?.connection_status?.is_following));
    }
  }, [profileData?.connection_status?.is_following]);

  const connectionActions = [
    { value: "remove", label: "Remove", icon: <CrossUserIcon /> },
    { value: "follow", label: "Follow", icon: <FollowUserIcon /> },
    { value: "unfollow", label: "Unfollow", icon: <UnfollowUserIcon /> },
  ];

  const filterFollowUnfollow = connectionActions.filter((action) =>
    isFollowing ? action.value !== "follow" : action.value !== "unfollow",
  );

  const handleConnect = async (id: any) => {
    const payload = {
      user_id: profileData?.id,
    };

    try {
      const result = await sendRequest({ payload }).unwrap();
      setRequestSentId(id);
      toast.success(result.message || "Connection request sent!");
    } catch (error) {
      console.error("Error sending connection request:", error);
      toast.error("Failed to send connection request.");
    }
  };

  const handleWithdraw = async () => {
    try {
      await removeConnection({ id: userId || profileData?.id }).unwrap();
      toast.success("Invitation withdrawn.");
      setWithdrawOpen(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not withdraw the invitation.");
    }
  };

  const handleMessageCreate = async () => {
    try {
      const response = await startConversation(profileData?.id).unwrap();
      router.push(`/mu/message/${response.data.id}`);
    } catch (error) {
      toast.error(error?.data?.message || "Failed to start conversation.");
    }
  };

  const handleConnectionAction = async (action: string) => {
    const targetUserId = userId || profileData?.id;
    try {
      if (action === "remove") {
        await removeConnection({ id: targetUserId }).unwrap();
        toast.success("Connection removed successfully!");
      } else if (action === "accept") {
        await requestAccept({
          id: profileData?.connection_status?.pending_request_id,
        }).unwrap();
        toast.success("Connection request accepted!");
      } else if (action === "follow") {
        setLocalIsFollowing(true);
        await followUser({ userId: targetUserId }).unwrap();
        toast.success("Followed successfully!");
      } else if (action === "unfollow") {
        setLocalIsFollowing(false);
        await unfollowUser({ userId: targetUserId }).unwrap();
        toast.success("Unfollowed successfully!");
      }
    } catch (error: any) {
      setLocalIsFollowing(Boolean(profileData?.connection_status?.is_following));
      toast.error(error?.data?.message || "Action failed. Try again.");
    }
  };

  return (
    <div>
      {!profileData?.is_own_profile && (
        <div className="flex items-center gap-4">
          {profileData?.connection_status?.action_label === "Connected" && (
            <div className="flex items-center gap-4">
              <ButtonReuseable
                onClick={handleMessageCreate}
                icon={
                  <MessageIcon className="w-4.5 h-4.5 mt-1 text-whiteColor" />
                }
                title="Message"
                className="cursor-pointer py-2! text-whiteColor rounded-md bg-primaryColor hover:bg-primaryColor/90 transition-all duration-200 disabled:cursor-not-allowed hover:shadow-lg disabled:opacity-70 disabled:bg-bgColor"
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-10.25 items-center justify-between gap-2.5 rounded-md border border-borderColor bg-white px-3.5 py-2 text-sm font-medium text-headerColor transition-colors hover:bg-gray-50 focus:outline-hidden cursor-pointer shadow-2xs"
                  >
                    <span>Connected</span>
                    <ChevronDown className="h-4 w-4 text-grayColor1 shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-36 bg-white p-1 border border-borderColor shadow-md"
                >
                  {filterFollowUnfollow.map((action) => (
                    <DropdownMenuItem
                      key={action.value}
                      onClick={() => handleConnectionAction(action.value)}
                      className="flex items-center gap-2 px-2.5 py-2 text-sm text-headerColor cursor-pointer hover:bg-[#EEF2F6] rounded-sm transition-colors"
                    >
                      <span className="shrink-0">{action.icon}</span>
                      <span>{action.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          {profileData?.connection_status?.state === "pending_sent" && (
            <div className="flex items-center gap-4">
              {/* LinkedIn-style: one "Pending" button; clicking it asks to withdraw. */}
              <button
                type="button"
                onClick={() => setWithdrawOpen(true)}
                title="Withdraw invitation"
                className="flex h-10.25 items-center gap-2 rounded-md border border-borderColor bg-white px-4 py-2 text-sm font-medium text-descriptionColor transition-colors hover:bg-gray-50 hover:text-headerColor cursor-pointer"
              >
                <Clock className="h-4 w-4 shrink-0" />
                <span>Pending</span>
              </button>
              {canDirectMessage && (
                <ButtonReuseable
                  onClick={handleMessageCreate}
                  icon={
                    <MessageIcon className="w-4.5 h-4.5 mt-1 text-whiteColor" />
                  }
                  title="Direct Message"
                  className="cursor-pointer py-2! text-whiteColor rounded-md bg-primaryColor hover:bg-primaryColor/90 transition-all duration-200 shadow-xs"
                />
              )}
            </div>
          )}
          {profileData?.connection_status?.state === "pending_received" && (
            <div className="flex items-center gap-4">
              <ButtonReuseable
                icon={<MdDone />}
                title={profileData?.connection_status?.action_label || "Accept"}
                onClick={() => handleConnectionAction("accept")}
                className="bg-primaryColor! py-2!"
              />
              <ButtonReuseable
                title="Ignore"
                onClick={() => handleConnectionAction("remove")}
                className="bg-bgColor! text-descriptionColor! py-2!"
              />
              {canDirectMessage && (
                <ButtonReuseable
                  onClick={handleMessageCreate}
                  icon={
                    <MessageIcon className="w-4.5 h-4.5 mt-1 text-whiteColor" />
                  }
                  title="Direct Message"
                  className="cursor-pointer py-2! text-whiteColor rounded-md bg-primaryColor hover:bg-primaryColor/90 transition-all duration-200 shadow-xs"
                />
              )}
            </div>
          )}
          {profileData?.connection_status?.state === "not_connected" && (
            <div className="flex flex-wrap items-center gap-2">
              <ButtonReuseable
                title={profileData?.connection_status?.action_label || "Connect"}
                icon={<PlusUserIcon />}
                onClick={() => handleConnect(userId)}
                className="bg-primaryColor! py-2!"
              />
              {canDirectMessage && (
                <ButtonReuseable
                  onClick={handleMessageCreate}
                  icon={
                    <MessageIcon className="w-4.5 h-4.5 mt-1 text-whiteColor" />
                  }
                  title="Direct Message"
                  className="cursor-pointer py-2! text-whiteColor rounded-md bg-primaryColor hover:bg-primaryColor/90 transition-all duration-200 shadow-xs"
                />
              )}
            </div>
          )}

          {profileData?.id && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Profile safety options"
                  title="More options"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48 bg-white border border-gray-200 shadow-lg"
              >
                <DropdownMenuItem
                  onClick={() => setReportOpen(true)}
                  className="cursor-pointer flex items-center gap-2 text-sm text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                >
                  <Flag className="h-4 w-4" />
                  <span>Report Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isBlockingUser}
                  onClick={async () => {
                    try {
                      await blockUser(profileData.id).unwrap();
                      toast.success(
                        `Blocked ${profileData?.name || profileData?.first_name || "user"}.`,
                      );
                    } catch (err: unknown) {
                      const e = err as { data?: { message?: string } };
                      toast.error(
                        e?.data?.message || "Could not block this user.",
                      );
                    }
                  }}
                  className="cursor-pointer flex items-center gap-2 text-sm text-slate-700"
                >
                  <Ban className="h-4 w-4 text-slate-500" />
                  <span>Block User</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      <WithdrawInvitationDialog
        open={withdrawOpen}
        setOpen={setWithdrawOpen}
        userName={
          profileData?.name ||
          [profileData?.first_name, profileData?.last_name]
            .filter(Boolean)
            .join(" ")
        }
        isLoading={isRemovingConnection}
        onConfirm={handleWithdraw}
      />

      {profileData?.id && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          reportableType="user"
          reportableId={profileData.id}
          targetTitle={
            profileData?.name ||
            [profileData?.first_name, profileData?.last_name]
              .filter(Boolean)
              .join(" ") ||
            "User Profile"
          }
          targetSubtitle={
            profileData?.title ||
            (profileData?.username ? `@${profileData.username}` : undefined)
          }
          ownerName={
            profileData?.name ||
            [profileData?.first_name, profileData?.last_name]
              .filter(Boolean)
              .join(" ") ||
            "this user"
          }
          canBlockOwner
        />
      )}
    </div>
  );
}

export default ProfileConnectionAction;

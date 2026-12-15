"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import {
  useRemoveRequestMutation,
  useRequestAcceptMutation,
  useRequestRejectMutation,
} from "@/feature/slice/connect/connectSlice";
import { useStartConversationMutation } from "@/feature/slice/message/messageSlice";
import { MessageIcon, UserMinusIcon } from "@/public/svgIcons/Icons";
import { Loader, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import ConnectionUnfriendDialog from "./ConnectionUnfriendDialog";

interface ActionProps {
  id: number;
  status: any;
  userId?: number;
}

export const ConnectionActionButtons = ({
  id,
  status,
  userId,
}: ActionProps) => {
  const router = useRouter();
  const [isUnfriend, setIsUnfriend] = useState(false);
  const [identyConnection, setIdentyConnection] = useState("");
  const [requestAccept, { isLoading: isAccepting }] =
    useRequestAcceptMutation();
  const [requestReject, { isLoading: isRejecting }] =
    useRequestRejectMutation();
  const [cancelRequest, { isLoading: isCanceling }] =
    useRemoveRequestMutation();
  const [startConversation, { isLoading: isStartingConversation }] =
    useStartConversationMutation();
  const handleConnectionAction = async (type: "accept" | "ignore") => {
    try {
      if (type === "accept") {
        const response = await requestAccept({ id }).unwrap();
        toast.success(response.message || "Connection request accepted!");
        setIdentyConnection("accept");
        return;
      }

      const response = await requestReject({ id }).unwrap();
      toast.success(response.message || "Connection request ignored.");
    } catch (error) {
      toast.error(
        error?.data?.message || "Failed to process connection request.",
      );
    }
  };

  const handleCancelSent = async () => {
    try {
      // The API removes by member, never by connection row id.
      const targetId = userId;
      if (!targetId) {
        toast.error("Failed to identify request to withdraw.");
        return;
      }
      const response = await cancelRequest({ id: targetId }).unwrap();
      toast.success(response?.message || "Connection request withdrawn.");
    } catch (error: any) {
      toast.error(
        error?.data?.message || "Failed to withdraw connection request.",
      );
    }
  };

  const handleMessageCreate = async () => {
    try {
      const response = await startConversation(userId).unwrap();
      router.push(`/mu/message/${response.data.id}`);
      
    } catch (error) {
      toast.error(error?.data?.message || "Failed to start conversation.");
    }
  };

  const renderButtons = () => {
    switch (status) {
      case "accepted":
        return (
          <div className="flex items-center gap-3">
            <button
              onClick={handleMessageCreate}
              title="Message"
              className={BUTTON_STYLES.outlineIconBtn}
            >
              <MessageIcon className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={() => setIsUnfriend(true)}
              title="Unfriend"
              className={`${BUTTON_STYLES.outlineIconBtn} disabled:shadow-transparent disabled:cursor-not-allowed disabled:opacity-70 disabled:border-borderColor disabled:bg-bgColor`}
            >
              <UserMinusIcon className="w-4.5 h-4.5" />
            </button>
          </div>
        );

      case "pending":
        return (
          <div className="flex items-center gap-2">
            {identyConnection === "ignore" ? (
              <button
                disabled={isAccepting || isRejecting}
                className={BUTTON_STYLES.iconBtn}
              >
                <X className="h-4 w-4" />
              </button>
            ) : identyConnection === "accept" ? (
              <Link
                href={`/mu/profile/${userId}`}
                className={BUTTON_STYLES.primary}
              >
                View profile
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  disabled={isRejecting}
                  onClick={() => handleConnectionAction("ignore")}
                  className={`${BUTTON_STYLES.secondary} border border-borderColor disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-bgColor`}
                >
                  {isRejecting ? "Ignoring..." : "Ignore"}
                </button>
                <button
                  disabled={isAccepting}
                  onClick={() => handleConnectionAction("accept")}
                  className={`${BUTTON_STYLES.primary} disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-bgColor`}
                >
                  {isAccepting ? (
                    <span className="">
                      <Loader className="w-4.5 animate-spin h-4.5 " />
                    </span>
                  ) : (
                    "Accept"
                  )}
                </button>
              </div>
            )}
          </div>
        );

      case "sent":
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isCanceling}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleCancelSent();
              }}
              className={`${BUTTON_STYLES.borderBtn} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isCanceling ? "Withdrawing..." : "Withdraw"}
            </button>
          </div>
        );

      case "connected":
        return (
          <div className="flex items-center gap-2">
            <Link href={`/mu/profile/${id}`} className={BUTTON_STYLES.primary}>
              View profile
            </Link>
            <button
              disabled={isAccepting || isRejecting}
              className={BUTTON_STYLES.iconBtn}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );

      default:
        // Follow controls live in FollowToggleButton on the Following & Followers tabs.
        return null;
    }
  };

  return (
    <>
      {renderButtons()}
      {isUnfriend && (
        <ConnectionUnfriendDialog
          setOpen={setIsUnfriend}
          open={isUnfriend}
          userId={userId}
        />
      )}
    </>
  );
};

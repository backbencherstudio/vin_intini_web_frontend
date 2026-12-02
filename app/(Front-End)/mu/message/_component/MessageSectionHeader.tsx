import emptyImage from "@/public/empty_user.jpg";
import { VerifyBadgeIcon } from "@/public/svgIcons/Icons";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import SafetyMenuDialog from "./SafetyMenuDialog";

function MessageSectionHeader({
  conversationList,
  conversationId,
  isOtherUserTyping,
  connectionState,
  onSafetyUpdated,
}: any) {


  return (
    <div className="border-b border-gray-100 bg-white">
      <div className="flex p-2.5 sm:px-4 sm:py-3 w-full items-center justify-between gap-2">
        <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
          <Link
            href="/mu/message"
            className="md:hidden p-1.5 -ml-1 hover:bg-gray-100 rounded-md text-gray-600 transition shrink-0"
            aria-label="Back to conversations"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="w-9 h-9 md:w-10 md:h-10 overflow-hidden rounded-full ring-1 ring-gray-200/80 shrink-0">
            <Image
              src={
                conversationList?.other_user?.profile_image_url || emptyImage
              }
              width={40}
              height={40}
              className="rounded-full w-full h-full object-center object-cover"
              alt=""
            />
          </div>

          <div className="space-y-0.5 min-w-0 flex-1">
            <Link
              href={
                conversationList?.other_user?.username ||
                conversationList?.other_user?.id
                  ? `/mu/profile/${conversationList?.other_user?.username || conversationList?.other_user?.id}`
                  : "#"
              }
              className="flex items-center gap-1.5 no-underline group min-w-0"
            >
              <p className="font-semibold text-base md:text-lg text-headerColor group-hover:text-primaryColor transition-colors no-underline truncate">
                {conversationList?.other_user?.name}
              </p>
              {conversationList?.other_user?.has_premium && (
                <VerifyBadgeIcon className="w-4 h-4 md:w-4.5 md:h-4.5 text-primaryColor shrink-0" />
              )}
            </Link>
            <p className="text-xs truncate">
              {isOtherUserTyping ? (
                <span className="text-primaryColor font-medium animate-pulse">
                  typing...
                </span>
              ) : (
                <span className="text-descriptionColor!">
                  {conversationList?.other_user?.title || "No title"}
                </span>
              )}
              {connectionState !== "connected" && (
                <span className="ml-2 inline-flex items-center gap-1.5 text-[11px] text-amber-700" role="status" aria-live="polite">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {connectionState === "subscription_error" || connectionState === "unavailable"
                    ? "Live updates unavailable"
                    : "Reconnecting…"}
                </span>
              )}
            </p>
          </div>
        </div>
        <SafetyMenuDialog
          targetUserId={conversationList?.other_user?.id}
          targetName={conversationList?.other_user?.name}
          isBlocked={Boolean(conversationList?.other_user?.is_blocked)}
          blockedByMe={Boolean(conversationList?.other_user?.blocked_by_me)}
          conversationId={conversationId}
          onSafetyUpdated={onSafetyUpdated}
        />
      </div>
    </div>
  );
}

export default MessageSectionHeader;

import emptyImage from "@/public/empty_user.jpg";
import { VerifyBadgeIcon } from "@/public/svgIcons/Icons";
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
    <div>
      <div className="flex p-3! md:p-4! w-full items-center justify-between">
        <div className="flex items-center gap-2! md:gap-3!">
          <div className="w-10 h-10 overflow-hidden rounded-sm">
            <Image
              src={
                conversationList?.other_user?.profile_image_url || emptyImage
              }
              width={40}
              height={40}
              className="rounded-sm w-full h-full object-center object-cover"
              alt=""
            />
          </div>

          <div className="space-y-0.5">
            <Link
              href={
                conversationList?.other_user?.username ||
                conversationList?.other_user?.id
                  ? `/mu/profile/${conversationList?.other_user?.username || conversationList?.other_user?.id}`
                  : "#"
              }
              className="flex items-center gap-2 no-underline group"
            >
              <p className="font-semibold text-lg text-headerColor group-hover:text-primaryColor transition-colors no-underline">
                {conversationList?.other_user?.name}
              </p>
              {conversationList?.other_user?.has_premium && (
                <VerifyBadgeIcon className="w-4.5 h-4.5 mt-0.5 text-primaryColor" />
              )}
            </Link>
            <p className="text-xs">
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

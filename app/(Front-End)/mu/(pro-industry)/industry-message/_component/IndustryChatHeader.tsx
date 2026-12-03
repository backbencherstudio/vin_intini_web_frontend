"use client";

import SafetyMenuDialog from "@/app/(Front-End)/mu/message/_component/SafetyMenuDialog";
import emptyImage from "@/public/empty_user.jpg";
import { VerifyBadgeIcon } from "@/public/svgIcons/Icons";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface IndustryChatHeaderProps {
  user?: any;
  industry?: any;
  mode?: "industry" | "user";
  conversationId?: number | string;
  isOtherUserTyping?: boolean;
  connectionState?: string;
  onSafetyUpdated?: () => void;
}

function IndustryChatHeader({
  user,
  industry,
  mode = "industry",
  conversationId,
  isOtherUserTyping = false,
  connectionState = "connected",
  onSafetyUpdated,
}: IndustryChatHeaderProps) {
  const router = useRouter();

  const isIndustryView = mode === "industry";
  const displayName = isIndustryView ? user?.name : industry?.name;
  const displayImage = isIndustryView ? user?.profile_image_url : industry?.logo;
  const displaySubtitle = isIndustryView ? (user?.title || "Mind Unite Member") : (industry?.tagline || industry?.industry || "Company");
  const hasPremium = isIndustryView ? Boolean(user?.has_premium) : Boolean(industry);
  const userIdentifier = user?.username || user?.id;
  const profileHref = isIndustryView ? (userIdentifier ? `/mu/profile/${userIdentifier}` : "#") : `/mu/industry/${industry?.id}`;

  return (
    <div className="border-b border-gray-100 bg-white">
      <div className="flex p-2.5 sm:px-4 sm:py-3 w-full items-center justify-between gap-2">
        <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => router.push(isIndustryView ? "/mu/industry-message" : "/mu/message")}
            className="md:hidden p-1.5 -ml-1 hover:bg-gray-100 rounded-md text-gray-600 transition shrink-0"
            aria-label="Back to conversations"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 md:w-10 md:h-10 overflow-hidden rounded-full ring-1 ring-gray-200/80 shrink-0">
            <Image
              src={displayImage || emptyImage}
              width={40}
              height={40}
              className="rounded-full h-full w-full object-center object-cover"
              alt={displayName || "Participant"}
            />
          </div>

          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {profileHref !== "#" ? (
                <Link
                  href={profileHref}
                  className="font-semibold text-base md:text-lg text-headerColor truncate no-underline hover:text-primaryColor transition-colors"
                >
                  {displayName}
                </Link>
              ) : (
                <h4 className="font-semibold text-base md:text-lg text-headerColor truncate">
                  {displayName}
                </h4>
              )}
              {hasPremium && (
                <VerifyBadgeIcon className="w-4 h-4 md:w-4.5 md:h-4.5 text-primaryColor shrink-0" />
              )}
            </div>
            <p className="text-xs truncate">
              {isOtherUserTyping ? (
                <span className="text-primaryColor font-medium animate-pulse">
                  typing...
                </span>
              ) : (
                <span className="text-descriptionColor!">
                  {displaySubtitle}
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

        <div className="flex items-center gap-1">
          <SafetyMenuDialog
            targetUserId={isIndustryView ? user?.id : industry?.owner_id}
            targetName={displayName}
            isBlocked={Boolean(isIndustryView ? user?.is_blocked : industry?.is_blocked)}
            blockedByMe={Boolean(isIndustryView ? user?.blocked_by_me : industry?.blocked_by_me)}
            industryConversationId={conversationId}
            onSafetyUpdated={onSafetyUpdated}
          />
        </div>
      </div>
    </div>
  );
}

export default IndustryChatHeader;


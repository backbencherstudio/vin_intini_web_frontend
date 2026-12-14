"use client";

import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import { useSendRequestMutation } from "@/feature/slice/connect/connectSlice";
import emptyImg from "@/public/empty_user.jpg";
import { Check, Clock, Loader2, ThumbsUp, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";

export interface LikedUserItem {
  id: number | string;
  username?: string | null;
  name: string;
  title?: string | null;
  profile_image: string | null;
  is_self?: boolean;
  has_verified_badge?: boolean;
  relationship_status?: "self" | "connected" | "pending" | "not_connected";
  liked_at?: string | null;
}

interface PostLikeListCardProps {
  like: LikedUserItem;
  onNavigate?: () => void;
}

function PostLikeListCard({ like, onNavigate }: PostLikeListCardProps) {
  const [optimisticPending, setOptimisticPending] = useState(false);
  const [sendRequest, { isLoading: isSending }] = useSendRequestMutation();

  const profileHref = `/mu/profile/${like.username || like.id}`;
  const subtitle =
    like.title?.trim() || (like.username ? `@${like.username}` : null);

  const effectiveStatus = optimisticPending
    ? "pending"
    : like.is_self
      ? "self"
      : like.relationship_status;

  const handleConnect = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const res = await sendRequest({ payload: { user_id: like.id } }).unwrap();
      setOptimisticPending(true);
      toast.success(res?.message || "Connection request sent!");
    } catch (error: any) {
      toast.error(
        error?.data?.message || "Failed to send connection request.",
      );
    }
  };

  return (
    <div className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50/90 transition-colors">
      <Link
        href={profileHref}
        onClick={onNavigate}
        className="flex items-center gap-3 min-w-0 flex-1 group"
      >
        <div className="relative w-11 h-11 shrink-0">
          <div className="w-11 h-11 rounded-full overflow-hidden ring-1 ring-borderColor bg-gray-100">
            <Image
              src={like?.profile_image || emptyImg}
              alt={like?.name || "User profile"}
              width={88}
              height={88}
              unoptimized
              className="w-full h-full object-cover"
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-primaryColor text-white flex items-center justify-center ring-2 ring-white shadow-xs"
          >
            <ThumbsUp className="w-2.5 h-2.5 fill-current" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1">
            <p className="text-sm font-semibold text-headerColor group-hover:text-primaryColor transition-colors truncate">
              {like?.name || "Unknown User"}
            </p>
            <VerifiedBadge
              show={like?.has_verified_badge}
              className="h-3.5 w-3.5"
            />
          </div>
          {subtitle && (
            <p className="text-xs text-descriptionColor truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </Link>

      <div className="shrink-0">
        {effectiveStatus === "self" ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
            You
          </span>
        ) : effectiveStatus === "connected" ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primaryColor/10 text-primaryColor">
            <Check className="w-3 h-3" />
            Connected
          </span>
        ) : effectiveStatus === "pending" ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        ) : effectiveStatus === "not_connected" ? (
          <button
            type="button"
            onClick={handleConnect}
            disabled={isSending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-primaryColor/40 text-primaryColor hover:bg-primaryColor hover:text-white hover:border-primaryColor transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UserPlus className="w-3.5 h-3.5" />
            )}
            <span>Connect</span>
          </button>
        ) : (
          <Link
            href={profileHref}
            onClick={onNavigate}
            className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium border border-borderColor text-headerColor hover:border-primaryColor hover:text-primaryColor transition-colors"
          >
            View
          </Link>
        )}
      </div>
    </div>
  );
}

export default PostLikeListCard;

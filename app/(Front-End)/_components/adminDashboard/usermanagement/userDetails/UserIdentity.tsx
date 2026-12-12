"use client";

import { useToggleUserSuspendMutation } from "@/feature/slice/admin/user-management";
import type { AdminUserDetails } from "@/feature/slice/admin/user-management/userTypes";
import emptyImage from "@/public/empty_user.jpg";
import { Ban, Check, Copy, Info, RotateCcw, Trash2, UserX } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import toast from "react-hot-toast";
import { MIN_SUSPENSION_REASON_LENGTH } from "./SuspendUserDialog";

/** Full-page user record in the admin dashboard. */
export const adminUserProfileHref = (id: number | string, tab?: string) =>
  `/dashboard/user-management/users/${id}${tab ? `?tab=${tab}` : ""}`;

/** The user directory. */
export const USERS_LIST_HREF = "/dashboard/user-management/users";

/** The user directory filtered to a member's plan, used for breadcrumbs. */
export const tierListLink = (tier: string | null | undefined) => {
  if (tier === "premium") return { label: "Premium users", href: `${USERS_LIST_HREF}?tier=premium` };
  if (tier === "pro_industry") return { label: "Industry Pro users", href: `${USERS_LIST_HREF}?tier=pro_industry` };
  return { label: "Basic users", href: `${USERS_LIST_HREF}?tier=basic` };
};

const TIER_LABELS: Record<string, { label: string; className: string }> = {
  basic: { label: "Basic", className: "border-[#B5E6EC] bg-[#EDF8F6] text-[#038A9D]" },
  premium: { label: "Premium", className: "border-violet-200 bg-violet-50 text-violet-700" },
  pro_industry: { label: "Industry Pro", className: "border-amber-200 bg-amber-50 text-amber-700" },
};

export function UserAvatar({
  user,
  size,
}: {
  user: { full_name: string; profile_image_url?: string | null; is_deleted?: boolean };
  size: number;
}) {
  const [failed, setFailed] = useState(false);
  const src = (!failed && user.profile_image_url) || emptyImage;

  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-100"
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt={user.full_name}
        fill
        sizes={`${size}px`}
        unoptimized={src !== emptyImage}
        onError={() => setFailed(true)}
        className={`object-cover ${user.is_deleted ? "grayscale" : ""}`}
      />
    </span>
  );
}

export function StatusBadge({ user }: { user: AdminUserDetails }) {
  if (user.is_deleted) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
        <UserX className="h-3 w-3" /> {user.is_purged ? "Closed" : "Pending deletion"}
      </span>
    );
  }
  if (user.is_suspended) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
        <Ban className="h-3 w-3" /> Suspended
      </span>
    );
  }
  if (user.onboarding_complete === false) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Incomplete sign-up
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
    </span>
  );
}

export function TierBadge({ tier }: { tier: string | null | undefined }) {
  const config = TIER_LABELS[tier ?? "basic"] ?? {
    label: String(tier ?? "Basic").replaceAll("_", " "),
    className: "border-gray-200 bg-gray-50 text-gray-700",
  };
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${config.className}`}>{config.label}</span>;
}

export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the email address.");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#04A1B7]/40 hover:text-[#04A1B7] cursor-pointer"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy email"}
    </button>
  );
}

/**
 * Suspend / reactivate with an inline confirmation step. Hidden for admins
 * and deleted accounts, which cannot be moderated from here.
 */
export function SuspendControl({
  user,
  align = "end",
}: {
  user: Pick<AdminUserDetails, "id" | "is_suspended"> & { is_admin?: boolean; is_deleted?: boolean };
  align?: "start" | "end";
}) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [toggleSuspend, { isLoading }] = useToggleUserSuspendMutation();

  if (user.is_admin || user.is_deleted) return null;

  const reasonTooShort = !user.is_suspended && reason.trim().length < MIN_SUSPENSION_REASON_LENGTH;

  const handleToggle = async () => {
    if (reasonTooShort) return;
    try {
      const res = await toggleSuspend({
        userId: user.id,
        is_suspended: !user.is_suspended,
        reason: user.is_suspended ? undefined : reason.trim(),
      }).unwrap();
      toast.success(res.message);
      setConfirming(false);
      setReason("");
    } catch (error) {
      const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
      toast.error(data?.errors?.reason?.[0] || data?.message || "Failed to update the account status.");
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
          user.is_suspended
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
        }`}
      >
        {user.is_suspended ? <RotateCcw className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
        {user.is_suspended ? "Reactivate account" : "Suspend account"}
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-label={user.is_suspended ? "Confirm reactivation" : "Confirm suspension"}
      className={`w-full rounded-lg border p-3 text-xs sm:w-80 ${
        user.is_suspended ? "border-emerald-200 bg-emerald-50/60 text-emerald-900" : "border-red-200 bg-red-50/60 text-red-900"
      } ${align === "end" ? "sm:ml-auto" : ""}`}
    >
      <p className="leading-5">
        {user.is_suspended
          ? "Reactivate this account? The member will be able to sign in again and is emailed."
          : "Suspend this account? The member is signed out of every device and cannot sign in until reactivated."}
      </p>
      {!user.is_suspended && (
        <textarea
          rows={2}
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-label="Suspension reason"
          placeholder={`Reason, at least ${MIN_SUSPENSION_REASON_LENGTH} characters (emailed to the member and shown at sign-in)`}
          className="mt-2 w-full rounded-md border border-red-200 bg-white p-2 text-xs text-gray-800 outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
        />
      )}
      <div className="mt-2.5 flex justify-end gap-1.5">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => setConfirming(false)}
          className="rounded-md border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isLoading || reasonTooShort}
          onClick={handleToggle}
          className={`rounded-md px-3 py-1.5 font-semibold text-white disabled:opacity-60 cursor-pointer ${
            user.is_suspended ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {isLoading ? "Saving…" : user.is_suspended ? "Reactivate" : "Suspend"}
        </button>
      </div>
    </div>
  );
}

/** Account-level warnings an admin must see before anything else. */
/** A member-written reason: clamped to three lines, with a toggle when it is long. */
export function ExpandableReason({ label, text }: { label: string; text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 160 || text.split("\n").length > 3;

  return (
    <div className="mt-2 rounded-md border border-current/15 bg-white/70 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p
        className={`mt-0.5 whitespace-pre-wrap break-words leading-relaxed ${
          long && !expanded ? "line-clamp-3" : "max-h-72 overflow-y-auto"
        }`}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-1 text-xs font-semibold underline underline-offset-2 cursor-pointer"
        >
          {expanded ? "Show less" : "Show full reason"}
        </button>
      )}
    </div>
  );
}

export function StatusBanners({ user, compact = false }: { user: AdminUserDetails; compact?: boolean }) {
  const base = `flex gap-2 rounded-lg border ${compact ? "p-2.5 text-xs" : "p-3 text-sm"}`;

  return (
    <>
      {user.is_deleted && (
        <div className={`${base} border-gray-300 bg-gray-50 text-gray-700`}>
          <UserX className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p>
              {user.is_purged
                ? "This account was closed and its personal data permanently removed. Only messages, payments and moderation history remain, shown as \u201cMind Unite Member\u201d."
                : `This account was closed${user.deleted_at ? ` on ${user.deleted_at}` : ""}. It is hidden from the network and the member can restore it by signing in${
                    user.deletion_request?.permanent_delete_at
                      ? ` before ${user.deletion_request.permanent_delete_at}`
                      : " until the deletion date"
                  }.`}
            </p>
            {!user.is_purged && user.deletion_request?.reason && (
              <ExpandableReason label="Reason for leaving" text={user.deletion_request.reason} />
            )}
          </div>
        </div>
      )}
      {!user.is_deleted && user.onboarding_complete === false && (
        <div className={`${base} border-amber-200 bg-amber-50 text-amber-800`}>
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This person signed up but has not finished their profile
            {user.email_verified === false ? " and has not verified their email" : ""}, so they do not appear in the
            network yet. Send a reminder or remove the sign-up from{" "}
            <a href={`${USERS_LIST_HREF}?status=incomplete`} className="font-semibold underline">
              Incomplete sign-ups
            </a>
            .
          </p>
        </div>
      )}
      {!user.is_deleted && user.is_suspended && (
        <div className={`${base} border-red-200 bg-red-50 text-red-800`}>
          <Ban className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p>
              This account is suspended{user.suspended_at ? ` since ${user.suspended_at}` : ""}. The member cannot sign in.
            </p>
            {user.suspension_reason && <ExpandableReason label="Suspension reason" text={user.suspension_reason} />}
          </div>
        </div>
      )}
      {user.deletion_request && !user.is_deleted && (
        <div className={`${base} border-amber-200 bg-amber-50 text-amber-800`}>
          <Trash2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p>
              The member requested account deletion
              {user.deletion_request.requested_at ? ` on ${user.deletion_request.requested_at}` : ""}
              {user.deletion_request.permanent_delete_at ? ` (permanent on ${user.deletion_request.permanent_delete_at})` : ""}.
            </p>
            {user.deletion_request.reason && (
              <ExpandableReason label="Reason for leaving" text={user.deletion_request.reason} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** Open reports or hidden posts — anything a moderator should follow up on. */
export const hasSafetyFlags = (user: AdminUserDetails) =>
  (user.moderation?.open_reports_against ?? 0) > 0 || (user.moderation?.hidden_posts ?? 0) > 0;

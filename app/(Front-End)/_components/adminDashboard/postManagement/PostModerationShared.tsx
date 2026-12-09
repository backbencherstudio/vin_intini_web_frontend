"use client";

import AdminUserDetailsPanel from "@/app/(Front-End)/_components/adminDashboard/usermanagement/AdminUserDetailsPanel";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import type {
  AdminPostStatus,
  AdminPostType,
  AdminPostVisibility,
} from "@/feature/slice/admin/posts/adminPostApi";
import emptyImage from "@/public/empty_user.jpg";
import {
  AlertTriangle,
  Building2,
  EyeOff,
  Globe,
  Lock,
  Trash2,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export const VISIBILITY_LABELS: Record<AdminPostVisibility, string> = {
  public: "Public",
  connections: "Connections",
  groups: "Group members",
  followers: "Followers",
  private: "Private",
};

export const COMMENT_PERMISSION_LABELS = {
  anyone: "Anyone",
  connections: "Connections only",
  no_one: "Comments turned off",
} as const;

export const HIDE_REASON_PRESETS = [
  "Spam or misleading content",
  "Harassment or bullying",
  "Hate speech or symbols",
  "Nudity or sexual content",
  "Violence or dangerous content",
  "False or medical misinformation",
  "Intellectual property violation",
] as const;

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } }).data;
    const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    return firstFieldError || data?.message || fallback;
  }
  return fallback;
}

const TYPE_STYLES: Record<
  AdminPostType,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  user: {
    label: "User",
    className: "bg-cyan-50 text-[#038A9D] border-cyan-200",
    Icon: UserRound,
  },
  group: {
    label: "Group",
    className: "bg-violet-50 text-violet-700 border-violet-200",
    Icon: UsersRound,
  },
  company: {
    label: "Company",
    className: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: Building2,
  },
};

export function PostTypeBadge({ type }: { type: AdminPostType }) {
  const style = TYPE_STYLES[type];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.className}`}
    >
      <style.Icon className="h-3 w-3" />
      {style.label}
    </span>
  );
}

export function PostStatusBadge({ status }: { status: AdminPostStatus }) {
  if (status === "hidden") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <EyeOff className="h-3 w-3" />
        Hidden
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Live
    </span>
  );
}

export function VisibilityChip({ visibility }: { visibility: AdminPostVisibility }) {
  const Icon =
    visibility === "public" ? Globe : visibility === "private" ? Lock : Users;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-600">
      <Icon className="h-3.5 w-3.5 text-gray-400" />
      {VISIBILITY_LABELS[visibility] ?? visibility}
    </span>
  );
}

export function Avatar({
  src,
  alt,
  size = 36,
  rounded = "full",
}: {
  src: string | null | undefined;
  alt: string;
  size?: number;
  rounded?: "full" | "lg";
}) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gray-100 ${rounded === "full" ? "rounded-full" : "rounded-lg"}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={src || emptyImage}
        alt={alt}
        width={size}
        height={size}
        unoptimized={Boolean(src)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

/**
 * Collects a takedown reason before hiding one or many posts.
 */
/**
 * A user's name that opens the admin "User details" panel. Admins cannot use
 * the member-facing profile pages, so this keeps them inside the dashboard.
 */
export function AdminUserLink({
  userId,
  children,
  className,
  title,
}: {
  userId: number | null | undefined;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!userId) {
    return <span className={className}>{children}</span>;
  }

  return (
    <>
      <button
        type="button"
        title={title ?? "View user details"}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`cursor-pointer text-left hover:text-[#04A1B7] hover:underline ${className ?? ""}`}
      >
        {children}
      </button>
      <CustomModal open={open} onOpenChange={setOpen} title="User details" size="xl">
        {open && <AdminUserDetailsPanel userId={userId} />}
      </CustomModal>
    </>
  );
}

type ModerationModalProps = {
  open: boolean;
  count: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason: string, notifyAuthor: boolean) => void;
};

export function HidePostModal(props: ModerationModalProps) {
  const { open, count, isSubmitting, onClose } = props;

  return (
    <CustomModal
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSubmitting) onClose();
      }}
      title={count > 1 ? `Hide ${count} posts?` : "Hide this post?"}
      size="sm"
    >
      {/* Mounted only while open so the form starts fresh every time. */}
      {open && <HidePostForm {...props} />}
    </CustomModal>
  );
}

function HidePostForm({ count, isSubmitting, onClose, onConfirm }: ModerationModalProps) {
  const [preset, setPreset] = useState<string>(HIDE_REASON_PRESETS[0]);
  const [details, setDetails] = useState("");
  const [notifyAuthor, setNotifyAuthor] = useState(true);

  const reason = preset === "other" ? details.trim() : [preset, details.trim()].filter(Boolean).join(" — ");

  return (
      <div className="space-y-4 pt-1 text-sm">
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-800">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Hidden posts disappear from the newsfeed, profiles, groups, and company pages
            immediately. You can restore them at any time. Open reports on{" "}
            {count > 1 ? "these posts" : "this post"} will be marked as resolved.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="hide-reason" className="text-xs font-semibold text-gray-700">
            Reason
          </label>
          <select
            id="hide-reason"
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
          >
            {HIDE_REASON_PRESETS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
            <option value="other">Other (write a reason)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="hide-details" className="text-xs font-semibold text-gray-700">
            {preset === "other" ? "Reason details" : "Additional context (optional)"}
          </label>
          <textarea
            id="hide-details"
            rows={3}
            maxLength={800}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="This is shared with the author if you notify them."
            className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={notifyAuthor}
            onChange={(e) => setNotifyAuthor(e.target.checked)}
            className="h-4 w-4 accent-[#04A1B7]"
          />
          Notify the author
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || reason.length < 3}
            onClick={() => onConfirm(reason, notifyAuthor)}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
          >
            <EyeOff className="h-4 w-4" />
            {isSubmitting ? "Hiding…" : count > 1 ? `Hide ${count} posts` : "Hide post"}
          </button>
        </div>
      </div>
  );
}

/**
 * Confirms a permanent delete of one or many posts.
 */
export function DeletePostModal(props: ModerationModalProps) {
  const { open, count, isSubmitting, onClose } = props;

  return (
    <CustomModal
      open={open}
      onOpenChange={(next) => {
        if (!next && !isSubmitting) onClose();
      }}
      title={count > 1 ? `Delete ${count} posts permanently?` : "Delete this post permanently?"}
      size="xsm"
    >
      {open && <DeletePostForm {...props} />}
    </CustomModal>
  );
}

function DeletePostForm({ count, isSubmitting, onClose, onConfirm }: ModerationModalProps) {
  const [reason, setReason] = useState("");
  const [notifyAuthor, setNotifyAuthor] = useState(true);

  return (
    <>
      <div className="space-y-4 pt-1 text-sm">
        <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This removes the {count > 1 ? "posts" : "post"} with all media, comments, replies,
            and likes. This cannot be undone. Consider hiding instead if you may need it for an
            appeal.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="delete-reason" className="text-xs font-semibold text-gray-700">
            Reason (optional)
          </label>
          <textarea
            id="delete-reason"
            rows={2}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={notifyAuthor}
            onChange={(e) => setNotifyAuthor(e.target.checked)}
            className="h-4 w-4 accent-red-600"
          />
          Notify the author
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(reason.trim(), notifyAuthor)}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            {isSubmitting ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </div>
    </>
  );
}

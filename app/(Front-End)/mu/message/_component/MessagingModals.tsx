"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useGetBlockedUsersQuery,
  useUnblockUserMutation,
} from "@/feature/slice/message/messageSlice";
import { downloadChatAttachment } from "@/lib/downloadChatFile";
import emptyImage from "@/public/empty_user.jpg";
import dayjs from "dayjs";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Loader2,
  MoreVertical,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { IoMdDoneAll } from "react-icons/io";

export function formatMessageDateLabel(isoDate?: string | null): string {
  if (!isoDate) return "";
  const date = dayjs(isoDate);
  if (!date.isValid()) return "";

  const now = dayjs();
  if (date.isSame(now, "day")) return "Today";
  if (date.isSame(now.subtract(1, "day"), "day")) return "Yesterday";
  if (date.isSame(now, "year")) return date.format("ddd, MMM D");
  return date.format("MMM D, YYYY");
}

export function isSameMessageDay(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  return dayjs(a).isSame(dayjs(b), "day");
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  isLoading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && !isLoading && onCancel()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={
              destructive
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-primaryColor hover:bg-primaryColor/90 text-white"
            }
          >
            {isLoading ? "Please wait…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface PreviewImageTarget {
  url: string;
  fileName?: string | null;
  messageId?: number | string | null;
  isIndustry?: boolean;
}

interface ImageLightboxModalProps {
  image: PreviewImageTarget | string | null;
  onClose: () => void;
}

export function ImageLightboxModal({ image, onClose }: ImageLightboxModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const resolved = useMemo<PreviewImageTarget | null>(
    () =>
      !image
        ? null
        : typeof image === "string"
          ? { url: image }
          : image,
    [image],
  );

  useEffect(() => {
    if (!resolved) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [resolved, onClose]);

  if (!resolved) return null;

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadChatAttachment(resolved);
    } catch {
      toast.error("Could not download image. Please try opening original.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <div
        className="relative max-w-4xl max-h-[90vh] flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 self-end">
          <button
            type="button"
            disabled={isDownloading}
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 disabled:opacity-60 text-white text-xs font-medium transition cursor-pointer"
          >
            {isDownloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            {isDownloading ? "Downloading…" : "Download"}
          </button>
          <a
            href={resolved.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open original
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved.url}
          alt={resolved.fileName || "Attachment preview"}
          className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
        />
      </div>
    </div>
  );
}

interface BlockedUsersModalProps {
  open: boolean;
  onClose: () => void;
}

export function BlockedUsersModal({ open, onClose }: BlockedUsersModalProps) {
  const { data, isLoading, refetch } = useGetBlockedUsersQuery(undefined, {
    skip: !open,
    refetchOnMountOrArgChange: true,
  });
  const [unblockUser, { isLoading: isUnblocking }] = useUnblockUserMutation();

  const blockedUsers = data?.data || [];

  const handleUnblock = async (userId: number, name: string) => {
    try {
      await unblockUser(userId).unwrap();
      toast.success(`Unblocked ${name}.`);
      void refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not unblock user.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Blocked Users</DialogTitle>
          <DialogDescription>
            Blocked users cannot send you messages or react to your conversations.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
          {isLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
              Loading blocked users…
            </div>
          ) : blockedUsers.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              You haven&apos;t blocked anyone.
            </div>
          ) : (
            blockedUsers.map((user: any) => (
              <div
                key={user.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-sm overflow-hidden shrink-0 border border-gray-100">
                    <Image
                      src={user.profile_image_url || emptyImage}
                      width={36}
                      height={36}
                      alt={user.name || "User"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-headerColor truncate">
                      {user.name}
                    </p>
                    {user.title && (
                      <p className="text-xs text-gray-400 truncate">
                        {user.title}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isUnblocking}
                  onClick={() => handleUnblock(user.id, user.name || "this user")}
                  className="shrink-0 text-xs"
                >
                  <ShieldOff className="w-3.5 h-3.5 mr-1 text-primaryColor" />
                  Unblock
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface ConversationRowActionsProps {
  isArchived: boolean;
  hasUnread: boolean;
  onToggleArchive: () => void;
  onToggleRead: () => void;
  onRequestDelete: () => void;
}

export function ConversationRowActions({
  isArchived,
  hasUnread,
  onToggleArchive,
  onToggleRead,
  onRequestDelete,
}: ConversationRowActionsProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label="Conversation actions"
          title="Conversation actions"
          className="p-1 rounded-full text-gray-400 hover:text-headerColor hover:bg-gray-200/70 opacity-100 md:opacity-0 md:group-hover/row:opacity-100 focus:opacity-100 transition cursor-pointer shrink-0"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onClick={(e) => e.stopPropagation()}
        className="w-48 bg-white border border-gray-200 shadow-lg"
      >
        <DropdownMenuItem
          onClick={onToggleArchive}
          className="cursor-pointer flex items-center gap-2 text-sm"
        >
          {isArchived ? (
            <>
              <ArchiveRestore className="w-4 h-4 text-gray-600" />
              <span>Unarchive Chat</span>
            </>
          ) : (
            <>
              <Archive className="w-4 h-4 text-gray-600" />
              <span>Archive Chat</span>
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onToggleRead}
          className="cursor-pointer flex items-center gap-2 text-sm"
        >
          {hasUnread ? (
            <>
              <Check className="w-4 h-4 text-gray-600" />
              <span>Mark as Read</span>
            </>
          ) : (
            <>
              <IoMdDoneAll className="w-4 h-4 text-gray-600" />
              <span>Mark as Unread</span>
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onRequestDelete}
          className="cursor-pointer flex items-center gap-2 text-sm text-red-600 focus:text-red-600"
        >
          <Trash2 className="w-4 h-4 text-red-500" />
          <span>Delete Chat</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ScrollToBottomButton({
  visible,
  onClick,
}: {
  visible: boolean;
  onClick: () => void;
}) {
  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Scroll to latest messages"
      title="Scroll to bottom"
      className="absolute bottom-3 right-4 z-20 w-9 h-9 rounded-full bg-white border border-gray-200 text-primaryColor hover:bg-primaryColor hover:text-white hover:border-primaryColor shadow-md flex items-center justify-center transition cursor-pointer"
    >
      <ChevronDown className="w-5 h-5" />
    </button>
  );
}

interface NewMessagePillProps {
  count: number;
  onClick: () => void;
}

export function NewMessagePill({ count, onClick }: NewMessagePillProps) {
  if (count <= 0) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primaryColor text-white text-xs font-medium shadow-lg hover:opacity-90 transition cursor-pointer whitespace-nowrap"
    >
      <ChevronDown className="w-3.5 h-3.5" />
      <span>
        {count === 1 ? "1 new message" : `${count} new messages`}
      </span>
    </button>
  );
}

export function UnreadMessagesDivider({ count }: { count?: number }) {
  return (
    <div
      className="flex items-center gap-3 my-3"
      role="separator"
      aria-label="Unread messages"
    >
      <div className="h-px flex-1 bg-primaryColor/30" />
      <span className="px-2.5 py-0.5 rounded-full bg-primaryColor/10 text-primaryColor text-[11px] font-semibold whitespace-nowrap">
        {count && count > 0
          ? `${count} unread ${count === 1 ? "message" : "messages"}`
          : "Unread messages"}
      </span>
      <div className="h-px flex-1 bg-primaryColor/30" />
    </div>
  );
}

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
import {
  registerMediaPlayback,
  unregisterMediaPlayback,
} from "@/lib/mediaPlayback";
import emptyImage from "@/public/empty_user.jpg";
import dayjs from "dayjs";
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Loader2,
  MoreVertical,
  RotateCcw,
  ShieldOff,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  fileSize?: number | null;
  mediaType?: "image" | "video";
  messageId?: number | string | null;
  isIndustry?: boolean;
  /** Who sent it ("You" for the viewer's own messages); shown instead of the file name. */
  senderName?: string | null;
  senderAvatar?: string | null;
  sentAt?: string | null;
}

interface ImageLightboxModalProps {
  image: PreviewImageTarget | string | null;
  onClose: () => void;
}

function formatLightboxSentAt(value?: string | null): string {
  if (!value) return "";
  const sent = dayjs(value);
  if (!sent.isValid()) return "";
  if (sent.isSame(dayjs(), "day")) return `Today at ${sent.format("h:mm A")}`;
  if (sent.isSame(dayjs().subtract(1, "day"), "day")) {
    return `Yesterday at ${sent.format("h:mm A")}`;
  }
  return sent.format(
    sent.isSame(dayjs(), "year") ? "MMM D [at] h:mm A" : "MMM D, YYYY [at] h:mm A",
  );
}

export function ImageLightboxModal({ image, onClose }: ImageLightboxModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const zoomRef = useRef<number>(1);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const suppressBackdropClickRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const resolved = useMemo<PreviewImageTarget | null>(
    () =>
      !image
        ? null
        : typeof image === "string"
          ? { url: image }
          : image,
    [image],
  );

  const isVideo = useMemo(() => {
    if (!resolved) return false;
    if (resolved.mediaType === "video") return true;
    if (resolved.mediaType === "image") return false;
    const target = `${resolved.fileName || ""} ${resolved.url}`;
    return /\.(mp4|webm|ogg|mov|avi|mkv)(\?|$)/i.test(target);
  }, [resolved]);

  const pauseLightboxVideo = useCallback(() => {
    const el = videoRef.current;
    if (el && !el.paused) {
      el.pause();
    }
  }, []);

  const clampPan = useCallback(
    (nextPan: { x: number; y: number }, targetZoom: number) => {
      if (targetZoom <= 1) return { x: 0, y: 0 };
      const imgEl = imgRef.current;
      const stageEl = stageRef.current;
      if (!imgEl || !stageEl) return nextPan;
      const scaledW = imgEl.offsetWidth * targetZoom;
      const scaledH = imgEl.offsetHeight * targetZoom;
      const maxX = Math.max(0, (scaledW - stageEl.clientWidth) / 2 + 48);
      const maxY = Math.max(0, (scaledH - stageEl.clientHeight) / 2 + 48);
      return {
        x: Math.min(maxX, Math.max(-maxX, nextPan.x)),
        y: Math.min(maxY, Math.max(-maxY, nextPan.y)),
      };
    },
    [],
  );

  const applyZoom = useCallback(
    (updater: number | ((prev: number) => number)) => {
      const current = zoomRef.current;
      const rawNext = typeof updater === "function" ? updater(current) : updater;
      const next = Math.min(3.5, Math.max(1, Number(rawNext.toFixed(2))));
      zoomRef.current = next;
      setZoom(next);
      setPan((prevPan) => clampPan(prevPan, next));
    },
    [clampPan],
  );

  const handleClose = useCallback(() => {
    zoomRef.current = 1;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsPanning(false);
    dragStateRef.current = null;
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!resolved) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overscrollBehavior = "none";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", handleKey);

    const backdropEl = backdropRef.current;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isVideo) return;
      const step = -e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0022);
      if (Math.abs(step) < 0.01) return;
      applyZoom((z) => z + step);
    };
    backdropEl?.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.removeEventListener("keydown", handleKey);
      backdropEl?.removeEventListener("wheel", handleWheel);
      unregisterMediaPlayback(pauseLightboxVideo);
    };
  }, [resolved, isVideo, handleClose, applyZoom, pauseLightboxVideo]);

  if (!resolved || typeof document === "undefined") return null;

  const senderName = resolved.senderName?.trim() || "";
  const sentAtLabel = formatLightboxSentAt(resolved.sentAt);
  const mediaLabel = isVideo ? "Video" : "Photo";
  const displayName = senderName ? `${mediaLabel} from ${senderName}` : mediaLabel;

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadChatAttachment(resolved);
    } catch {
      toast.error(
        `Could not download ${isVideo ? "video" : "image"}. Please try opening original.`,
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleImagePointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (zoomRef.current <= 1) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    setIsPanning(true);
  };

  const handleImagePointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      drag.moved = true;
    }
    setPan(
      clampPan(
        { x: drag.originX + dx, y: drag.originY + dy },
        zoomRef.current,
      ),
    );
  };

  const handleImagePointerEnd = (e: React.PointerEvent<HTMLImageElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.moved) {
      suppressBackdropClickRef.current = true;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setIsPanning(false);
  };

  const handleBackdropClick = () => {
    if (suppressBackdropClickRef.current) {
      suppressBackdropClickRef.current = false;
      return;
    }
    handleClose();
  };

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-md flex flex-col select-none overscroll-none animate-in fade-in duration-150"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={isVideo ? "Video preview" : "Image preview"}
    >
      {/* Top Toolbar */}
      <header
        onClick={(e) => e.stopPropagation()}
        className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-white/10 bg-black/45 shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          {senderName && resolved.senderAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolved.senderAvatar}
              alt=""
              draggable={false}
              className="w-9 h-9 rounded-full object-cover bg-white/10 ring-1 ring-white/15 shrink-0"
            />
          ) : senderName ? (
            <div className="w-9 h-9 rounded-full bg-white/15 ring-1 ring-white/15 flex items-center justify-center text-sm font-semibold text-white shrink-0">
              {senderName.charAt(0).toUpperCase()}
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-white/10 ring-1 ring-white/15 flex items-center justify-center text-white/90 shrink-0">
              {isVideo ? (
                <Film className="w-4 h-4" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate max-w-[140px] sm:max-w-xs md:max-w-md">
              {senderName || mediaLabel}
            </p>
            {sentAtLabel && (
              <p className="text-xs text-white/60 truncate">{sentAtLabel}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isVideo && (
            <div className="flex items-center rounded-lg bg-white/10 border border-white/10 p-0.5 mr-0.5 sm:mr-1">
              <button
                type="button"
                onClick={() => applyZoom((z) => z - 0.5)}
                disabled={zoom <= 1}
                aria-label="Zoom out"
                title="Zoom out"
                className="p-1.5 rounded-md text-white/85 hover:text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => applyZoom(1)}
                title="Reset zoom"
                className="px-1.5 sm:px-2 text-[11px] font-medium text-white/80 hover:text-white tabular-nums cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => applyZoom((z) => z + 0.5)}
                disabled={zoom >= 3.5}
                aria-label="Zoom in"
                title="Zoom in"
                className="p-1.5 rounded-md text-white/85 hover:text-white hover:bg-white/10 disabled:opacity-35 transition cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={() => applyZoom(1)}
                  aria-label="Reset zoom"
                  title="Reset"
                  className="hidden sm:inline-flex p-1.5 rounded-md text-white/85 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={isDownloading}
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-primaryColor hover:bg-primaryColor/90 disabled:opacity-60 text-white text-xs font-medium shadow-sm transition cursor-pointer"
          >
            {isDownloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isDownloading ? "Downloading…" : "Download"}
            </span>
          </button>

          <a
            href={resolved.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white text-xs font-medium transition"
            title="Open original in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Open original</span>
          </a>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close preview"
            title="Close (Esc)"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white transition cursor-pointer ml-0.5 sm:ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Centered Media Stage */}
      <div
        ref={stageRef}
        className="flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-hidden overscroll-none touch-none"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative flex items-center justify-center max-w-full max-h-full"
        >
          {isVideo ? (
            <video
              key={resolved.url}
              ref={videoRef}
              src={resolved.url}
              controls
              autoPlay
              playsInline
              onPlay={() => registerMediaPlayback(pauseLightboxVideo)}
              className="max-w-[92vw] max-h-[calc(100dvh-130px)] rounded-xl shadow-2xl bg-black border border-white/10 outline-none"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={resolved.url}
              alt={displayName}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
              onDoubleClick={() => applyZoom((z) => (z > 1 ? 1 : 2))}
              onPointerDown={handleImagePointerDown}
              onPointerMove={handleImagePointerMove}
              onPointerUp={handleImagePointerEnd}
              onPointerCancel={handleImagePointerEnd}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: "center center",
              }}
              className={`max-w-[92vw] max-h-[calc(100dvh-130px)] rounded-xl object-contain shadow-2xl select-none touch-none ${
                isPanning ? "transition-none" : "transition-transform duration-150 ease-out"
              } ${
                zoom > 1
                  ? isPanning
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : "cursor-zoom-in"
              }`}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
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
  const [unblockUser] = useUnblockUserMutation();
  const [unblockingIds, setUnblockingIds] = useState<number[]>([]);
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<number, boolean>>({});

  const blockedUsers = data?.data || [];

  const handleUnblock = async (userId: number, name: string) => {
    setUnblockingIds((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    try {
      await unblockUser(userId).unwrap();
      toast.success(`Unblocked ${name}.`);
      await refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not unblock user.");
    } finally {
      setUnblockingIds((prev) => prev.filter((id) => id !== userId));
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
            blockedUsers.map((user: any) => {
              const isRowUnblocking = unblockingIds.includes(user.id);
              const avatarSrc =
                failedAvatarIds[user.id] || !user.profile_image_url
                  ? emptyImage
                  : user.profile_image_url;
              return (
                <div
                  key={user.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-gray-100 bg-gray-100">
                      <Image
                        src={avatarSrc}
                        width={36}
                        height={36}
                        alt={user.name || "User"}
                        onError={() =>
                          setFailedAvatarIds((prev) =>
                            prev[user.id] ? prev : { ...prev, [user.id]: true },
                          )
                        }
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
                    disabled={isRowUnblocking}
                    onClick={() => void handleUnblock(user.id, user.name || "this user")}
                    className="shrink-0 text-xs cursor-pointer transition-colors disabled:cursor-not-allowed"
                  >
                    {isRowUnblocking ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin text-primaryColor" />
                    ) : (
                      <ShieldOff className="w-3.5 h-3.5 mr-1 text-primaryColor" />
                    )}
                    {isRowUnblocking ? "Unblocking…" : "Unblock"}
                  </Button>
                </div>
              );
            })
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
          className="p-1 rounded-full text-gray-400 hover:text-headerColor hover:bg-gray-200/70 transition cursor-pointer shrink-0"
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
          className="cursor-pointer flex items-center gap-2 text-sm text-gray-700"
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
          className="cursor-pointer flex items-center gap-2 text-sm text-gray-700"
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
          className="cursor-pointer flex items-center gap-2 text-sm text-gray-700"
        >
          <Trash2 className="w-4 h-4 text-gray-600" />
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

/** The other member's small photo under the newest message of mine they have seen. */
export function SeenAvatar({ name, src }: { name?: string | null; src?: string | null }) {
  return (
    <div className="flex justify-end mt-1 pr-1">
      <Image
        src={src || emptyImage}
        width={16}
        height={16}
        className="w-4 h-4 rounded-full object-cover ring-1 ring-white"
        alt={name ? `Seen by ${name}` : "Seen"}
        title={name ? `Seen by ${name}` : "Seen"}
      />
    </div>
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

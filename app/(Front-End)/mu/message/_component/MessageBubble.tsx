import { truncateText } from "@/lib/utils";
import dayjs from "dayjs";
import { useEffect, useRef, type MouseEvent, type TouchEvent } from "react";
import {
  Check,
  Image as ImageIcon,
  MoreVertical,
  RotateCcw,
  Trash2,
} from "lucide-react";
import MessageFileRenderer from "./MessageFileRenderer";
import MessageReactions from "./MessageReactions";
import type { PreviewImageTarget } from "./MessagingModals";

interface MessageBubbleProps {
  msg: any;
  highlighted?: boolean;
  canInteract?: boolean;
  isIndustry?: boolean;
  currentUserId?: number | string;
  otherUserName?: string;
  /** Avatars for the media viewer header (who sent the photo / video). */
  otherUserAvatar?: string | null;
  myAvatar?: string | null;
  onReact: (messageId: number, emoji: string) => void;
  onReply?: (msg: any) => void;
  onRequestDelete?: (msg: any) => void;
  onViewFile: (url: string) => void;
  onPreviewImage?: (target: PreviewImageTarget) => void;
  onContextMenu?: (e: MouseEvent<HTMLDivElement>) => void;
  onOpenMenuAt?: (x: number, y: number) => void;
  onJumpToReply?: (replyId: any) => void;
  getReplyText?: (replyId: any) => string;
  getReplyTarget?: (replyId: any) => any;
  onRetryFailed?: (msg: any) => void;
  onDiscardFailed?: (tempId: number) => void;
}

export function isImageMessage(msg: any): boolean {
  const category = String(msg?.file_category || "").toLowerCase();
  const target = String(msg?.file_name || msg?.file_url || "");
  return (
    category === "image" ||
    msg?.type === "image" ||
    /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i.test(target)
  );
}

export function isVideoMessage(msg: any): boolean {
  const category = String(msg?.file_category || "").toLowerCase();
  const target = String(msg?.file_name || msg?.file_url || "");
  return (
    category === "video" ||
    msg?.type === "video" ||
    /\.(mp4|webm|mov|avi|mkv)$/i.test(target)
  );
}

export function getMessagePreview(msg: any) {
  if (!msg) return "";
  if (msg.message) return msg.message;
  if (msg.type === "voice") return "Voice message";
  if (isImageMessage(msg)) return "Photo";
  if (msg.type === "video") return "Video";
  if (msg.file_name) return msg.file_name;
  return "Attachment";
}

export function shouldGroupWithPrevious(prevMsg: any, msg: any): boolean {
  if (!prevMsg || !msg) return false;
  if (Boolean(prevMsg.is_mine) !== Boolean(msg.is_mine)) return false;
  if (!prevMsg.created_at || !msg.created_at) return false;
  return Math.abs(dayjs(msg.created_at).diff(dayjs(prevMsg.created_at), "minute")) <= 2;
}

const TIME_FORMAT = "hh:mm A";

function ReplyReference({
  msg,
  variant,
  currentUserId,
  otherUserName,
  onJumpToReply,
  getReplyText,
  getReplyTarget,
}: {
  msg: any;
  variant: "sender" | "receiver";
  currentUserId?: number | string;
  otherUserName?: string;
  onJumpToReply?: (replyId: any) => void;
  getReplyText?: (replyId: any) => string;
  getReplyTarget?: (replyId: any) => any;
}) {
  const reply = msg?.reply_to;
  const replyId = reply?.id ?? msg?.reply_to_id;
  if (!reply && !replyId) return null;

  const fallbackTarget = replyId != null ? getReplyTarget?.(replyId) : null;
  const resolvedReply =
    fallbackTarget || reply ? { ...(fallbackTarget ?? {}), ...(reply ?? {}) } : null;

  const hasReplyImage = Boolean(
    resolvedReply && isImageMessage(resolvedReply) && resolvedReply?.file_url,
  );
  const text =
    (resolvedReply ? getMessagePreview(resolvedReply) : "") ||
    getReplyText?.(replyId) ||
    "Original message";
  const isReplyMine =
    typeof resolvedReply?.is_mine === "boolean"
      ? resolvedReply.is_mine
      : currentUserId != null &&
        resolvedReply?.sender_id != null &&
        Number(resolvedReply.sender_id) === Number(currentUserId);
  const authorLabel = isReplyMine
    ? "You"
    : resolvedReply?.sender_name || otherUserName || "Message";

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onJumpToReply?.(reply?.id ?? replyId);
      }}
      className={`mb-2 flex items-stretch gap-2 rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors min-w-0 ${
        variant === "sender"
          ? "bg-white/85 hover:bg-white border border-[#C5E7ED]"
          : "bg-[#F3F5F7] hover:bg-[#EAEFF3] border border-gray-200/70"
      }`}
    >
      <span className="w-[3px] shrink-0 rounded-full bg-primaryColor" />
      <div className="w-full flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <h5 className="block text-[11px] font-semibold leading-tight truncate text-headerColor">
            {authorLabel}
          </h5>
          <p className="flex items-center gap-1 text-[11.5px] leading-snug mt-0.5 min-w-0 text-descriptionColor">
            {hasReplyImage && <ImageIcon className="w-3 h-3 shrink-0" />}
            <span className="truncate">{truncateText(text, 72)}</span>
          </p>
        </div>
        {hasReplyImage && (
          <div className="w-9 h-9 rounded-md overflow-hidden shrink-0 border bg-gray-200 border-gray-200/80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedReply.file_url}
              alt={resolvedReply?.file_name || "Photo"}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function BubbleContent({
  msg,
  variant,
  isIndustry,
  currentUserId,
  otherUserName,
  onOpenMedia,
  onJumpToReply,
  getReplyText,
  getReplyTarget,
}: {
  msg: any;
  variant: "sender" | "receiver";
  isIndustry?: boolean;
  currentUserId?: number | string;
  otherUserName?: string;
  onOpenMedia: (url: string) => void;
  onJumpToReply?: (replyId: any) => void;
  getReplyText?: (replyId: any) => string;
  getReplyTarget?: (replyId: any) => any;
}) {
  return (
    <div className="relative break-words whitespace-pre-wrap min-w-0 max-w-full">
      <ReplyReference
        msg={msg}
        variant={variant}
        currentUserId={currentUserId}
        otherUserName={otherUserName}
        onJumpToReply={onJumpToReply}
        getReplyText={getReplyText}
        getReplyTarget={getReplyTarget}
      />
      {msg?.message}
      {(msg?.type === "file" ||
        msg?.type === "image" ||
        msg?.type === "video" ||
        msg?.type === "voice") &&
        msg?.file_url && (
          <MessageFileRenderer
            msg={msg}
            variant={variant}
            isIndustry={isIndustry}
            onViewFile={onOpenMedia}
          />
        )}
    </div>
  );
}

export default function MessageBubble({
  msg,
  highlighted,
  canInteract = true,
  isIndustry = false,
  currentUserId,
  otherUserName,
  otherUserAvatar,
  myAvatar,
  onReact,
  onViewFile,
  onPreviewImage,
  onContextMenu,
  onOpenMenuAt,
  onJumpToReply,
  getReplyText,
  getReplyTarget,
  onRetryFailed,
  onDiscardFailed,
}: MessageBubbleProps) {
  const isOptimistic =
    Number(msg.id) < 0 ||
    msg.send_status === "sending" ||
    msg.send_status === "failed";
  const hasReactions = Boolean(msg?.reactions?.length);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    touchStartRef.current = null;
  };

  useEffect(() => clearLongPress, []);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!onOpenMenuAt || isOptimistic || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const startX = touch.clientX;
    const startY = touch.clientY;
    touchStartRef.current = { x: startX, y: startY };
    longPressTimerRef.current = setTimeout(() => {
      onOpenMenuAt(startX, startY);
      longPressTimerRef.current = null;
    }, 450);
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1) {
      clearLongPress();
      return;
    }
    const touch = e.touches[0];
    if (
      Math.abs(touch.clientX - touchStartRef.current.x) > 10 ||
      Math.abs(touch.clientY - touchStartRef.current.y) > 10
    ) {
      clearLongPress();
    }
  };

  const handleOpenMedia = (url: string) => {
    const isVideo = isVideoMessage(msg);
    if ((isImageMessage(msg) || isVideo) && onPreviewImage) {
      onPreviewImage({
        url,
        fileName: msg?.file_name,
        fileSize: msg?.file_size,
        mediaType: isVideo ? "video" : "image",
        messageId: msg?.id,
        isIndustry,
        senderName: msg?.is_mine ? "You" : otherUserName || null,
        senderAvatar: msg?.is_mine ? myAvatar || null : otherUserAvatar || null,
        sentAt: msg?.created_at || null,
      });
      return;
    }
    onViewFile(url);
  };

  const canOpenMenu = Boolean(onOpenMenuAt) && !isOptimistic && (canInteract || Boolean(msg?.is_mine));

  const handleOpenMenuFromButton = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!onOpenMenuAt || !canOpenMenu) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = msg?.is_mine ? Math.max(12, rect.right - 208) : rect.left;
    const y = rect.bottom + 6;
    onOpenMenuAt(x, y);
  };

  const actionMenuTrigger = canOpenMenu ? (
    <button
      type="button"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={handleOpenMenuFromButton}
      aria-label="Message actions"
      title="Message actions"
      className="p-1.5 rounded-full text-gray-400 hover:text-headerColor hover:bg-gray-200/75 opacity-0 group-hover/message:opacity-100 group-focus-within/message:opacity-100 focus:opacity-100 transition-opacity duration-150 cursor-pointer shrink-0"
    >
      <MoreVertical className="w-4 h-4" />
    </button>
  ) : null;

  if (!msg.is_mine) {
    return (
      <div
        id={`message-${msg.id}`}
        data-message-id={msg.id}
        className={`w-full group/message rounded-t-xl rounded-r-xl transition-colors duration-700 ease-out ${
          highlighted ? "bg-primaryColor/15" : "bg-transparent"
        } ${hasReactions ? "mb-3.5" : ""}`}
      >
        <div className="flex items-center gap-1.5 w-full min-w-0">
          <div className="relative w-fit max-w-[85%] sm:max-w-sm rounded-t-xl rounded-r-xl min-w-0">
            <div
              onContextMenu={onContextMenu}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={clearLongPress}
              onTouchCancel={clearLongPress}
              className="relative w-fit max-w-full bg-white border border-gray-200/85 shadow-[0_1px_2px_rgba(15,23,42,0.04)] text-headerColor px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-t-xl rounded-r-xl text-[14px] leading-relaxed"
            >
              <BubbleContent
                msg={msg}
                variant="receiver"
                isIndustry={isIndustry}
                currentUserId={currentUserId}
                otherUserName={otherUserName}
                onOpenMedia={handleOpenMedia}
                onJumpToReply={onJumpToReply}
                getReplyText={getReplyText}
                getReplyTarget={getReplyTarget}
              />
              <span className="block text-[10.5px] text-right text-gray-400 mt-1 leading-none">
                {dayjs(msg?.created_at).format(TIME_FORMAT)}
              </span>
              <MessageReactions
                reactions={msg?.reactions}
              myReaction={msg?.my_reaction}
              currentUserId={currentUserId}
                variant="receiver"
                canInteract={canInteract && !isOptimistic}
                onReact={(emoji) => onReact(msg.id, emoji)}
              />
            </div>
          </div>
          {actionMenuTrigger}
        </div>
      </div>
    );
  }

  return (
    <div
      id={`message-${msg.id}`}
      data-message-id={msg.id}
      className={`w-full group/message rounded-t-xl rounded-l-xl transition-colors duration-700 ease-out ${
        highlighted ? "bg-primaryColor/15" : "bg-transparent"
      } ${hasReactions ? "mb-3.5" : ""}`}
    >
      <div className="flex items-center justify-end gap-1.5 w-full min-w-0">
        {actionMenuTrigger}
        <div className="relative w-fit max-w-[85%] sm:max-w-sm rounded-t-xl rounded-l-xl min-w-0">
          <div
            onContextMenu={onContextMenu}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={clearLongPress}
            onTouchCancel={clearLongPress}
            className="relative w-fit max-w-full border border-[#BDE4EB] bg-[#E2F4F7] shadow-[0_1px_2px_rgba(4,161,183,0.08)] text-[#18292F] px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-t-xl rounded-l-xl text-[14px] leading-relaxed break-words whitespace-pre-wrap"
          >
            <BubbleContent
              msg={msg}
              variant="sender"
              isIndustry={isIndustry}
              currentUserId={currentUserId}
              otherUserName={otherUserName}
              onOpenMedia={handleOpenMedia}
              onJumpToReply={onJumpToReply}
              getReplyText={getReplyText}
              getReplyTarget={getReplyTarget}
            />
            <span className="flex items-center justify-end gap-1 text-[10.5px] text-[#52747C] mt-1 leading-none">
              {msg.send_status === "sending" ? (
                "Sending…"
              ) : msg.send_status === "failed" ? (
                <span className="inline-flex items-center gap-2 text-red-600">
                  <span>Failed to send</span>
                  {onRetryFailed && (
                    <button
                      type="button"
                      onClick={() => onRetryFailed(msg)}
                      className="inline-flex items-center gap-0.5 underline hover:text-red-800 cursor-pointer"
                      title="Retry sending"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                  {onDiscardFailed && (
                    <button
                      type="button"
                      onClick={() => onDiscardFailed(msg.id)}
                      className="inline-flex items-center gap-0.5 underline hover:text-red-800 cursor-pointer"
                      title="Remove failed message"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ) : (
                <>
                  <span>{dayjs(msg?.created_at).format(TIME_FORMAT)}</span>
                  {/* Sent, not seen yet. Once seen, the other member's photo shows under
                      the newest message of mine they have seen (SeenAvatar). */}
                  {!msg.is_seen && (
                    <Check className="w-3.5 h-3.5 text-[#689199]" aria-label="Sent" />
                  )}
                </>
              )}
            </span>
            <MessageReactions
              reactions={msg?.reactions}
              myReaction={msg?.my_reaction}
              currentUserId={currentUserId}
              variant="sender"
              canInteract={canInteract && !isOptimistic}
              onReact={(emoji) => onReact(msg.id, emoji)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

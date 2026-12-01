import { truncateText } from "@/lib/utils";
import dayjs from "dayjs";
import type { MouseEvent } from "react";
import toast from "react-hot-toast";
import {
  Check,
  CheckCheck,
  Copy,
  CornerUpLeft,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
} from "lucide-react";
import MessageFileRenderer from "./MessageFileRenderer";
import MessageReactEmojiAction from "./MessageReactEmojiAction";
import MessageReactions from "./MessageReactions";
import type { PreviewImageTarget } from "./MessagingModals";

interface MessageBubbleProps {
  msg: any;
  highlighted?: boolean;
  canInteract?: boolean;
  isIndustry?: boolean;
  currentUserId?: number | string;
  otherUserName?: string;
  onReact: (messageId: number, emoji: string) => void;
  onReply?: (msg: any) => void;
  onRequestDelete?: (msg: any) => void;
  onViewFile: (url: string) => void;
  onPreviewImage?: (target: PreviewImageTarget) => void;
  onContextMenu?: (e: MouseEvent<HTMLDivElement>) => void;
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

export function getMessagePreview(msg: any) {
  if (!msg) return "";
  if (msg.message) return msg.message;
  if (msg.type === "voice") return "Voice message";
  if (isImageMessage(msg)) return "Photo";
  if (msg.type === "video") return "Video";
  if (msg.file_name) return msg.file_name;
  return "Attachment";
}

const TIME_FORMAT = "hh:mm A";
const HOVER_ACTIONS_CLASS =
  "opacity-100 md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100 transition-opacity duration-150";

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
      className="mb-1.5 flex items-stretch gap-1.5 rounded-md overflow-hidden cursor-pointer"
    >
      <span
        className={`w-0.75 shrink-0 rounded-full ${
          variant === "sender" ? "bg-white" : "bg-primaryColor"
        }`}
      />
      <div className="bg-bgColor w-full px-2 py-1 flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <h5 className="block text-[11px] font-semibold text-headerColor leading-tight truncate">
            {authorLabel}
          </h5>
          <p className="flex items-center gap-1 text-[11px] text-descriptionColor leading-tight mt-0.5 min-w-0">
            {hasReplyImage && <ImageIcon className="w-3 h-3 shrink-0" />}
            <span className="truncate">{truncateText(text, 41)}</span>
          </p>
        </div>
        {hasReplyImage && (
          <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-gray-200 border border-gray-200/70">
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

function MessageActionBar({
  msg,
  variant,
  canInteract,
  onReact,
  onReply,
  onRequestDelete,
}: {
  msg: any;
  variant: "sender" | "receiver";
  canInteract: boolean;
  onReact: (messageId: number, emoji: string) => void;
  onReply?: (msg: any) => void;
  onRequestDelete?: (msg: any) => void;
}) {
  const handleCopy = async () => {
    if (!msg?.message || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(msg.message);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy message.");
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-full bg-white/95 border border-gray-200 shadow-xs px-1 py-0.5 ${HOVER_ACTIONS_CLASS}`}
    >
      {canInteract && (
        <MessageReactEmojiAction
          onReact={onReact}
          type={variant}
          id={msg.id}
        />
      )}
      {canInteract && onReply && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReply(msg);
          }}
          aria-label="Reply to message"
          title="Reply"
          className="p-1 rounded-full text-gray-400 hover:text-primaryColor hover:bg-gray-100 transition cursor-pointer"
        >
          <CornerUpLeft className="w-3.5 h-3.5" />
        </button>
      )}
      {msg?.message && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleCopy();
          }}
          aria-label="Copy message"
          title="Copy"
          className="p-1 rounded-full text-gray-400 hover:text-headerColor hover:bg-gray-100 transition cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      )}
      {msg?.is_mine && onRequestDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRequestDelete(msg);
          }}
          aria-label="Delete message"
          title="Delete"
          className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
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
    <div className="relative break-words whitespace-pre-wrap">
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
  onReact,
  onReply,
  onRequestDelete,
  onViewFile,
  onPreviewImage,
  onContextMenu,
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

  const handleOpenMedia = (url: string) => {
    if (isImageMessage(msg) && onPreviewImage) {
      onPreviewImage({
        url,
        fileName: msg?.file_name,
        messageId: msg?.id,
        isIndustry,
      });
      return;
    }
    onViewFile(url);
  };

  if (!msg.is_mine) {
    return (
      <div
        id={`message-${msg.id}`}
        data-message-id={msg.id}
        onContextMenu={onContextMenu}
        className={`w-full rounded-xl transition-all duration-500 ${
          highlighted ? "bg-primaryColor/12 -mx-2 px-2 py-1.5" : ""
        }`}
      >
        <div
          className={`relative w-fit max-w-full group/message rounded-t-xl rounded-r-xl transition-all duration-300 ${
            highlighted ? "ring-2 ring-primaryColor/70 ring-offset-2 shadow-md" : ""
          } ${hasReactions ? "mb-3.5" : ""}`}
        >
          <div className="relative w-fit max-w-xs sm:max-w-sm bg-[#F3F4F6] border border-[#F3F4F6]! p-2.5 rounded-t-xl rounded-r-xl text-sm">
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
            <span className="block text-[11px] text-right text-gray-400 mt-1 leading-none">
              {dayjs(msg?.created_at).format(TIME_FORMAT)}
            </span>
            <MessageReactions
              reactions={msg?.reactions}
              variant="receiver"
              canInteract={canInteract && !isOptimistic}
              onReact={(emoji) => onReact(msg.id, emoji)}
            />
          </div>
          {!isOptimistic && (canInteract || Boolean(msg?.message)) && (
            <div className="absolute left-full top-1/2 z-10 ml-1.5 -translate-y-1/2">
              <MessageActionBar
                msg={msg}
                variant="receiver"
                canInteract={canInteract}
                onReact={onReact}
                onReply={onReply}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      id={`message-${msg.id}`}
      data-message-id={msg.id}
      onContextMenu={onContextMenu}
      className={`w-full rounded-xl transition-all duration-500 ${
        highlighted ? "bg-primaryColor/12 -mx-2 px-2 py-1.5" : ""
      }`}
    >
      <div
        className={`relative w-fit max-w-xs sm:max-w-sm group/message ml-auto rounded-t-xl rounded-l-xl transition-all duration-300 ${
          highlighted ? "ring-2 ring-primaryColor ring-offset-2 shadow-md" : ""
        } ${hasReactions ? "mb-3.5" : ""}`}
      >
        <div className="relative w-fit max-w-xs sm:max-w-sm border border-primaryColor bg-primaryColor text-whiteColor p-2.5 rounded-t-xl rounded-l-xl text-sm break-words whitespace-pre-wrap">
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
        <span className="flex items-center justify-end gap-1 text-[11px] text-gray-100 mt-1 leading-none">
          {msg.send_status === "sending" ? (
            "Sending…"
          ) : msg.send_status === "failed" ? (
            <span className="inline-flex items-center gap-2 text-red-100">
              <span>Failed to send</span>
              {onRetryFailed && (
                <button
                  type="button"
                  onClick={() => onRetryFailed(msg)}
                  className="inline-flex items-center gap-0.5 underline hover:text-white cursor-pointer"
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
                  className="inline-flex items-center gap-0.5 underline hover:text-white cursor-pointer"
                  title="Remove failed message"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </span>
          ) : (
            <>
              <span>{dayjs(msg?.created_at).format(TIME_FORMAT)}</span>
              {msg.is_seen ? (
                <CheckCheck className="w-3.5 h-3.5 text-white" aria-label="Seen" />
              ) : (
                <Check className="w-3.5 h-3.5 text-white/75" aria-label="Sent" />
              )}
            </>
          )}
        </span>
        <MessageReactions
          reactions={msg?.reactions}
          variant="sender"
          canInteract={canInteract && !isOptimistic}
          onReact={(emoji) => onReact(msg.id, emoji)}
        />
      </div>
        {!isOptimistic && (
          <div className="absolute right-full top-1/2 z-10 mr-1.5 -translate-y-1/2">
            <MessageActionBar
              msg={msg}
              variant="sender"
              canInteract={canInteract}
              onReact={onReact}
              onReply={onReply}
              onRequestDelete={onRequestDelete}
            />
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import {
  IoArrowUndoOutline,
  IoCopyOutline,
  IoFlagOutline,
  IoTrashOutline,
} from "react-icons/io5";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

interface MessageContextMenuProps {
  x: number;
  y: number;
  canReact?: boolean;
  canReply?: boolean;
  canCopy?: boolean;
  canDelete?: boolean;
  canReport?: boolean;
  onClose: () => void;
  onReact?: (emoji: string) => void;
  /** The reaction I already gave: shown selected; choosing it again removes it. */
  myReaction?: string | null;
  onReply: () => void;
  onCopy?: () => void;
  onDelete: () => void;
  onReport?: () => void;
}

export default function MessageContextMenu({
  x,
  y,
  canReact = false,
  canReply = true,
  canCopy = false,
  canDelete,
  canReport = false,
  onClose,
  onReact,
  myReaction,
  onReply,
  onCopy,
  onDelete,
  onReport,
}: MessageContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const showReactions = canReact && Boolean(onReact);
  const clampedLeft = Math.max(
    12,
    Math.min(x, (typeof window !== "undefined" ? window.innerWidth : 400) - (showReactions ? 228 : 168)),
  );
  const clampedTop = Math.max(
    12,
    Math.min(y, (typeof window !== "undefined" ? window.innerHeight : 700) - (showReactions ? 185 : 130)),
  );

  return (
    <div
      ref={menuRef}
      style={{
        left: clampedLeft,
        top: clampedTop,
      }}
      className={`fixed z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 ${
        showReactions ? "w-52" : "w-40"
      }`}
    >
      {showReactions && (
        <div className="flex items-center justify-between gap-0.5 px-2 pb-1.5 mb-1 border-b border-gray-100">
          {QUICK_REACTIONS.map((emoji) => {
            const selected = Boolean(myReaction) && emoji === myReaction;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact?.(emoji)}
                aria-pressed={selected}
                className={`w-7 h-7 flex items-center justify-center rounded-full text-base transition cursor-pointer border ${
                  selected
                    ? "bg-primaryColor/10 border-primaryColor"
                    : "border-transparent hover:bg-gray-100"
                }`}
                aria-label={
                  selected ? `Remove your ${emoji} reaction` : `React with ${emoji}`
                }
                title={selected ? "Your reaction. Click to remove it" : undefined}
              >
                {emoji}
              </button>
            );
          })}
        </div>
      )}
      {canReply && (
        <button
          type="button"
          onClick={onReply}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <IoArrowUndoOutline className="text-base" />
          Reply
        </button>
      )}
      {canCopy && onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <IoCopyOutline className="text-base" />
          Copy
        </button>
      )}
      {canReport && onReport && (
        <button
          type="button"
          onClick={onReport}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <IoFlagOutline className="text-base" />
          Report message
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <IoTrashOutline className="text-base" />
          Delete
        </button>
      )}
    </div>
  );
}

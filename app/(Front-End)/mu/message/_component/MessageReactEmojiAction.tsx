"use client";

import { EmojiIcon } from "@/public/svgIcons/Icons";
import { EmojiStyle } from "emoji-picker-react";
import dynamic from "next/dynamic";
import { CSSProperties, useEffect, useRef, useState } from "react";
const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
});

function MessageReactEmojiAction({
  setSelectedEmoji,
  onReact,
  id,
  type,
}: {
  setSelectedEmoji?: (data: { emoji: string; id: any }) => void;
  onReact?: (id: number, emoji: string) => void;
  id: number;
  type: "sender" | "receiver";
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [messageId, setMessageId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showPicker) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setShowPicker(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPicker]);

  const handleEmojiClick = (emojiData: any) => {
    setSelectedEmoji?.({ emoji: emojiData.emoji, id: id });
    onReact?.(id, emojiData.emoji);
    setShowPicker(false);
  };
  const handleShowPicker = (targetId: number) => {
    setMessageId(targetId);
    setShowPicker((prev) => !prev);
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => handleShowPicker(id)}
        aria-label="React to message"
        title="React"
        className="p-1 rounded-full text-gray-400 hover:text-headerColor hover:bg-gray-100 transition cursor-pointer"
      >
        <EmojiIcon className="w-4 h-4 stroke-current" />
      </button>
      {showPicker && messageId === id && (
        <div
          className={`rounded-full z-30 absolute bottom-full mb-1.5 w-max shadow-xl ${
            type === "receiver" ? "left-0" : "right-0"
          }`}
        >
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            reactionsDefaultOpen
            allowExpandReactions={false}
            emojiStyle={EmojiStyle.FACEBOOK}
            className="h-7.5!"
            style={
              {
                "--epr-emoji-size": "16px",
                "--epr-emoji-padding": "2px",
                "--epr-horizontal-padding": "4px",
                "--epr-bg-color": "transparent",
                "--epr-picker-border-color": " #E5E7EB",
                "--epr-picker-border-radius": "20px",
                "--epr-picker-box-shadow": "none",
              } as CSSProperties
            }
            reactions={["1f60d", "1f603", "2764-fe0f", "1f44d", "1f44f"]}
          />
        </div>
      )}
    </div>
  );
}

export default MessageReactEmojiAction;

"use client";

import { useEffect, useRef, useState } from "react";

interface MessageReactionsProps {
  reactions?: any[];
  variant: "sender" | "receiver";
  /** The reaction I gave: marked in the list, where a click removes it. */
  myReaction?: string | null;
  currentUserId?: number | string | null;
  canInteract?: boolean;
  onReact?: (emoji: string) => void;
}

/**
 * All reactions of a message in one small pill, as in the app: the emojis, then the
 * total. A click lists who reacted with what; my own reaction can be removed there.
 */
export default function MessageReactions({
  reactions,
  variant,
  myReaction,
  currentUserId,
  canInteract = true,
  onReact,
}: MessageReactionsProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!reactions?.length) return null;

  const total = reactions.reduce(
    (sum: number, r: any) => sum + (Number(r?.count) || 0),
    0,
  );
  const shown = reactions.slice(0, 3);
  const side = variant === "sender" ? "right-2" : "left-2";

  const peopleOf = (r: any): string => {
    const users: any[] = Array.isArray(r?.users) ? r.users : [];
    if (users.length === 0) {
      const n = Number(r?.count) || 0;
      return `${n} ${n === 1 ? "person" : "people"}`;
    }
    return users
      .map((u: any) =>
        currentUserId != null && Number(u?.id) === Number(currentUserId)
          ? "You"
          : u?.name || "Member",
      )
      .join(", ");
  };

  return (
    <div ref={rootRef} className={`absolute -bottom-3 z-10 ${side}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${total} ${total === 1 ? "reaction" : "reactions"}`}
        className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full shadow-sm bg-white border border-gray-200 text-xs leading-none hover:bg-gray-50 cursor-pointer"
      >
        {shown.map((r: any, idx: number) => (
          <span key={r?.reaction || idx}>{r?.reaction}</span>
        ))}
        {total > 1 && (
          <span className="ml-0.5 text-[10px] font-semibold text-gray-600">
            {total}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Reactions"
          onClick={(e) => e.stopPropagation()}
          className={`absolute bottom-full mb-1.5 ${side.replace("-2", "-0")} w-60 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5`}
        >
          <p className="px-3 pb-1.5 mb-1 border-b border-gray-100 text-xs font-semibold text-gray-700">
            Reactions
          </p>
          {reactions.map((r: any, idx: number) => {
            const mine = Boolean(myReaction) && r?.reaction === myReaction;
            const removable = mine && canInteract && Boolean(onReact);
            return (
              <button
                key={r?.reaction || idx}
                type="button"
                disabled={!removable}
                onClick={() => {
                  if (!removable) return;
                  onReact?.(r.reaction);
                  setOpen(false);
                }}
                title={removable ? "Click to remove your reaction" : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-left ${
                  removable
                    ? "hover:bg-gray-50 cursor-pointer"
                    : "cursor-default"
                }`}
              >
                <span className="text-lg leading-none">{r?.reaction}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-gray-800">
                    {peopleOf(r)}
                  </span>
                  {removable && (
                    <span className="block text-[11px] text-gray-500">
                      Click to remove
                    </span>
                  )}
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  {Number(r?.count) || 0}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

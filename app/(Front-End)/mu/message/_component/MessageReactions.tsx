interface MessageReactionsProps {
  reactions?: any[];
  variant: "sender" | "receiver";
  /** The reaction I gave: shown selected, a click removes it. */
  myReaction?: string | null;
  canInteract?: boolean;
  onReact?: (emoji: string) => void;
}

export default function MessageReactions({
  reactions,
  variant,
  myReaction,
  canInteract = true,
  onReact,
}: MessageReactionsProps) {
  if (!reactions?.length) return null;

  return (
    <div
      className={`flex items-center gap-1 absolute -bottom-3 z-10 ${
        variant === "sender" ? "right-2" : "left-2"
      }`}
    >
      {reactions.map((react: any, idx: number) => {
        const mine = Boolean(myReaction) && react.reaction === myReaction;
        return (
          <button
            key={react.reaction || idx}
            type="button"
            disabled={!canInteract || !onReact}
            onClick={(e) => {
              e.stopPropagation();
              if (canInteract) onReact?.(react.reaction);
            }}
            aria-pressed={mine}
            title={
              canInteract
                ? mine
                  ? "Your reaction. Click to remove it"
                  : "Toggle reaction"
                : undefined
            }
            className={`px-1.5 py-0.5 rounded-full shadow-sm text-black border text-xs flex items-center gap-0.5 ${
              mine
                ? "bg-primaryColor/10 border-primaryColor"
                : "bg-white border-gray-200"
            } ${
              canInteract && onReact
                ? "hover:bg-gray-50 cursor-pointer"
                : "cursor-default"
            }`}
          >
            <span>{react.reaction}</span>
            {react.count > 1 && (
              <span className="text-[10px] font-semibold text-gray-600">
                {react.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface MessageReactionsProps {
  reactions?: any[];
  variant: "sender" | "receiver";
  canInteract?: boolean;
  onReact?: (emoji: string) => void;
}

export default function MessageReactions({
  reactions,
  variant,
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
      {reactions.map((react: any, idx: number) => (
        <button
          key={react.reaction || idx}
          type="button"
          disabled={!canInteract || !onReact}
          onClick={(e) => {
            e.stopPropagation();
            if (canInteract) onReact?.(react.reaction);
          }}
          title={canInteract ? "Toggle reaction" : undefined}
          className={`px-1.5 py-0.5 rounded-full shadow-sm bg-white text-black border border-gray-200 text-xs flex items-center gap-0.5 ${
            canInteract && onReact ? "hover:bg-gray-50 cursor-pointer" : "cursor-default"
          }`}
        >
          <span>{react.reaction}</span>
          {react.count > 1 && (
            <span className="text-[10px] font-semibold text-gray-600">
              {react.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

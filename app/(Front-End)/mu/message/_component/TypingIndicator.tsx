export default function TypingIndicator() {
  return (
    <div className="mt-3 flex items-center gap-1.5 bg-white border border-gray-200/85 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-3.5 py-3 rounded-t-xl rounded-r-xl w-fit text-xs animate-fade-in">
      <span className="flex gap-1 items-center">
        <span className="w-1.5 h-1.5 bg-primaryColor/75 rounded-full animate-bounce [animation-delay:-0.4s]" />
        <span className="w-1.5 h-1.5 bg-primaryColor/75 rounded-full animate-bounce [animation-delay:-0.20s]" />
        <span className="w-1.5 h-1.5 bg-primaryColor/75 rounded-full animate-bounce" />
      </span>
    </div>
  );
}

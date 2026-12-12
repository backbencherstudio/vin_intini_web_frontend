"use client";

import { RefreshCw } from "lucide-react";

/** Reloads the data on a User Management page; spins while the request is in flight. */
export default function RefreshButton({
  onRefresh,
  refreshing,
  label = "Refresh",
}: {
  onRefresh: () => void;
  refreshing: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={refreshing}
      aria-label={label}
      title={label}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 text-sm font-medium text-headerColor transition hover:border-[#04A1B7]/40 hover:text-[#04A1B7] disabled:cursor-wait disabled:opacity-70 cursor-pointer"
    >
      <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-[#04A1B7]" : ""}`} />
      <span>Refresh</span>
    </button>
  );
}

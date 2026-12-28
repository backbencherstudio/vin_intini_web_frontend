import { format, isToday, isYesterday } from "date-fns";
import Link from "next/link";

export interface ActivityFeedEntry {
  id: string | number;
  type?: string;
  title?: string;
  message?: string;
  time?: string;
  created_at?: string | null;
  created_at_human?: string;
  is_read?: boolean;
  actor_name?: string | null;
  actor_username?: string | null;
}

/** "Today, 9:18 AM", "Yesterday, 1:09 PM" or "Dec 22, 1:09 PM": never a bare clock time. */
export function activityWhen(item: ActivityFeedEntry): { label: string; full?: string } {
  const date = item.created_at ? new Date(item.created_at) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return { label: item.created_at_human || item.time || "" };
  }
  const time = format(date, "h:mm a");
  const label = isToday(date)
    ? `Today, ${time}`
    : isYesterday(date)
      ? `Yesterday, ${time}`
      : `${format(date, date.getFullYear() === new Date().getFullYear() ? "MMM d" : "MMM d, yyyy")}, ${time}`;
  return { label, full: format(date, "EEEE, MMM d, yyyy 'at' h:mm a") };
}

/** One line of the company's activity feed. */
export default function ActivityFeedItem({ item }: { item: ActivityFeedEntry }) {
  const when = activityWhen(item);
  return (
    <div className="flex items-start gap-3 border-b border-borderColor/70 py-3.5 first:pt-0 last:border-b-0 last:pb-0">
      <span
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full shadow-xs ${item.is_read ? "bg-gray-300" : "bg-buttonColor"}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h4 className="truncate text-sm font-semibold text-headerColor">{item.title}</h4>
          <time
            dateTime={item.created_at ?? undefined}
            title={when.full}
            className="shrink-0 text-xs whitespace-nowrap text-grayColor1"
          >
            {when.label}
          </time>
        </div>
        {item.message && (
          <p className="mt-0.5 line-clamp-2 text-sm text-grayColor1">
            {item.actor_name &&
              (item.actor_username ? (
                <Link
                  href={`/mu/profile/${item.actor_username}`}
                  className="font-semibold text-headerColor hover:text-primaryColor hover:underline"
                >
                  {item.actor_name}
                </Link>
              ) : (
                <span className="font-semibold text-headerColor">{item.actor_name}</span>
              ))}{" "}
            {item.message}
          </p>
        )}
      </div>
    </div>
  );
}

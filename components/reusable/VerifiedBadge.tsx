import { cn } from "@/lib/utils";
import { VerifyBadgeIcon } from "@/public/svgIcons/Icons";

type VerifiedBadgeProps = {
  /** Usually the API's has_verified_badge flag; nothing renders when it is falsy. */
  show?: boolean | null;
  className?: string;
};

/**
 * The blue check beside a member's or industry's name: members on an active plan,
 * industry owners and industry pages. Place it right after the name.
 */
export default function VerifiedBadge({ show, className }: VerifiedBadgeProps) {
  if (!show) {
    return null;
  }

  return (
    // "relative" keeps the hidden "Verified" text inside the badge: without it the text is
    // placed against an outer box and, inside a scrolling table, widens the whole page on phones.
    <span
      className="relative inline-flex shrink-0 items-center align-middle"
      title="Verified"
    >
      <VerifyBadgeIcon className={cn("h-4 w-4 text-primaryColor", className)} />
      <span className="sr-only">Verified</span>
    </span>
  );
}

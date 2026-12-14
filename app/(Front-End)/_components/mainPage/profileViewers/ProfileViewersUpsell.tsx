import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import Link from "next/link";
import { LuLock } from "react-icons/lu";

// All plans, like the sidebar's "Upgrade Now": every paid plan includes profile insights.
export const PROFILE_VIEWERS_PLAN_HREF = "/mu/subscription?billing=monthly";

/**
 * Shown to members whose plan does not include profile insights: blurred placeholder
 * rows (no real viewer data is ever sent to them) under an upgrade prompt.
 */
function ProfileViewersUpsell({
  total,
  periodDays,
}: {
  total: number;
  periodDays: number;
}) {
  const people = total === 1 ? "1 person" : `${total} people`;

  return (
    <div className="relative min-h-72 overflow-hidden rounded-md border border-borderColor">
      <ul aria-hidden="true" className="select-none blur-[3px]">
        {Array.from({ length: 3 }).map((_, index) => (
          <li
            key={index}
            className="flex items-center gap-3 border-b border-borderColor px-4 py-4 last:border-b-0"
          >
            <span className="h-12 w-12 shrink-0 rounded-full bg-gray-200" />
            <span className="flex-1 space-y-2">
              <span className="block h-3.5 w-40 max-w-full rounded bg-gray-200" />
              <span className="block h-3 w-56 max-w-full rounded bg-gray-100" />
            </span>
          </li>
        ))}
      </ul>

      <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 px-4 py-6 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-lightGreenColor/40 text-primaryColor">
          <LuLock className="h-5 w-5" />
        </span>
        <p className="mt-3 text-base font-semibold text-headerColor">
          See who&apos;s viewed your profile
        </p>
        <p className="mt-1 max-w-md text-sm leading-[140%] text-descriptionColor">
          {people} viewed your profile in the past {periodDays} days. Upgrade
          your plan to see who they are.
        </p>
        <Link
          href={PROFILE_VIEWERS_PLAN_HREF}
          className={`${BUTTON_STYLES.primary} mt-4 bg-primaryColor text-whiteColor hover:bg-primaryColor/90`}
        >
          Upgrade to see viewers
        </Link>
      </div>
    </div>
  );
}

export default ProfileViewersUpsell;

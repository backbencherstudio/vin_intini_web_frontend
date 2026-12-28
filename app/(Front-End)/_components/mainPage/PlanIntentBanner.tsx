"use client";

import { Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { clearPlanIntent, readPlanIntent, type PlanIntent } from "@/lib/planIntent";

/**
 * After sign-up, offers the plan the member picked on the home page's Plans & Pricing.
 * Shown once the profile setup is done (the setup banner comes first) and only to members
 * without a subscription; continuing or closing it forgets the pick.
 */
export default function PlanIntentBanner({
  ready,
  isSubscribed,
  onSubscriptionPage,
}: {
  ready: boolean;
  isSubscribed: boolean;
  onSubscriptionPage: boolean;
}) {
  const [intent, setIntent] = useState<PlanIntent | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (isSubscribed) {
      clearPlanIntent();
      return;
    }
    // localStorage is only there in the browser, so the pick is read after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIntent(readPlanIntent());
  }, [ready, isSubscribed]);

  if (!ready || isSubscribed || onSubscriptionPage || !intent) return null;

  const dismiss = () => {
    clearPlanIntent();
    setIntent(null);
  };

  const unit = intent.billingCycle === "yearly" ? "year" : "month";
  const price = Number(intent.billingRate);

  return (
    <div className="border-b border-primaryColor/30 bg-[#E8F8F9] px-4 py-2.5 shadow-xs">
      <div className="container flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-headerColor">
          <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-primaryColor" />
          <span>
            You picked the <span className="font-semibold">{intent.name}</span> plan
            {price > 0 && (
              <>
                {" "}
                (${price.toFixed(2)}/{unit})
              </>
            )}
            . Continue to checkout whenever you are ready.
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href={`/mu/subscription/${intent.id}`}
            onClick={clearPlanIntent}
            className="rounded-md bg-primaryColor px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            Continue to checkout
          </Link>
          <button
            type="button"
            aria-label="Dismiss plan reminder"
            onClick={dismiss}
            className="cursor-pointer rounded-md p-1 text-descriptionColor transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

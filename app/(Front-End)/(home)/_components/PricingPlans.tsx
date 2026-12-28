"use client";

import { useState } from "react";

import { SectionHeader } from "../../_components/mainPage/aboutUs/communityShared";
import BillingToggle, {
  BillingCycle,
} from "../../mu/(subscription)/_component/BillingToggle";
import SubscriptionCards from "../../mu/(subscription)/_component/SubscriptionPricingTable";
import { savePlanIntent } from "@/lib/planIntent";

export type PublicPlan = {
  id: number;
  name: string;
  short_description?: string | null;
  plan_type: string;
  billing_cycle: BillingCycle;
  billing_rate: string;
  original_billing_rate: string;
  discount_percent: number;
  badge_color?: string | null;
  features: { key: string; value: boolean | string }[];
};

/**
 * Plans & Pricing on the home page: the free Basic membership next to the paid plans, with what
 * each one includes, from the live plans (Admin → Subscription → Plan Pricing). A visitor's pick is
 * remembered, so after signing up they are offered that plan's checkout.
 */
export default function PricingPlans({ plans }: { plans: PublicPlan[] }) {
  const hasMonthly = plans.some((plan) => plan.billing_cycle === "monthly");
  const hasYearly = plans.some((plan) => plan.billing_cycle === "yearly");
  const [cycle, setCycle] = useState<BillingCycle>(hasMonthly ? "monthly" : "yearly");

  const shown = plans.filter((plan) => plan.billing_cycle === cycle);

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="w-full scroll-mt-24 py-12 sm:py-16 lg:py-24"
    >
      <div className="container">
        <SectionHeader
          headingId="pricing-heading"
          title="Plans &"
          highlight="Pricing"
          description="Start free and upgrade when you need more. Compare what each membership includes."
        />

        {hasMonthly && hasYearly && (
          <div className="mt-8 flex justify-center">
            <BillingToggle value={cycle} onChange={setCycle} />
          </div>
        )}

        <div className="mt-10">
          <SubscriptionCards
            plans={shown}
            billingCycle={cycle}
            planHref={() => "/sign-up"}
            onPlanSelect={(plan: PublicPlan) =>
              savePlanIntent({
                id: plan.id,
                name: plan.name,
                billingRate: plan.billing_rate,
                billingCycle: plan.billing_cycle,
              })
            }
            basicCta={{ label: "Join for Free", href: "/sign-up" }}
            compact
          />
        </div>
      </div>
    </section>
  );
}

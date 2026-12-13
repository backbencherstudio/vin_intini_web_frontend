import Link from "next/link";

/** The plan as the plans API returns it (prices are 2-decimal strings). */
export interface CheckoutPlan {
  id: number;
  name: string;
  billing_cycle: "monthly" | "yearly" | string;
  billing_rate: string | number;
  original_billing_rate?: string | number;
  discount_percent?: string | number;
  has_active_discount?: boolean;
  plan_type?: string;
  stripe_price_id?: string | null;
}

/**
 * Whether the plan can be paid by card on the web. (The API's checkout_type says "revenuecat" for
 * any plan that is also sold in the apps, even when it has a Stripe price, so it is not used here.)
 */
export const canBuyOnWeb = (plan: { stripe_price_id?: string | null }) =>
  Boolean(plan?.stripe_price_id);

export const formatUsd = (amount: string | number) =>
  `$${Number(amount || 0).toFixed(2)}`;

export const cycleUnit = (billingCycle: string) =>
  billingCycle === "yearly" ? "year" : "month";

/**
 * What the member pays today and on renewal. A plan discount is a one-time coupon on the first
 * invoice only, so the renewal price is always the plan's regular price.
 */
export const pricingOf = (plan: CheckoutPlan) => {
  const dueToday = Number(plan.billing_rate || 0);
  const regular = Number(plan.original_billing_rate || dueToday);
  const discountPercent = Number(plan.discount_percent || 0);
  const hasDiscount = discountPercent > 0 && regular > dueToday;

  return {
    dueToday,
    regular,
    discountPercent,
    hasDiscount,
    saving: hasDiscount ? regular - dueToday : 0,
    unit: cycleUnit(plan.billing_cycle),
  };
};

/** Required for US auto-renewal rules: say plainly what is charged, when, and how to stop it. */
export function RenewalNotice({ plan }: { plan: CheckoutPlan }) {
  const { regular, hasDiscount, unit } = pricingOf(plan);

  return (
    <p className="text-xs text-grayColor1 leading-relaxed">
      {hasDiscount
        ? `The discount applies to your first ${unit} only. After that, your plan renews automatically at ${formatUsd(regular)}/${unit}`
        : `Your plan renews automatically at ${formatUsd(regular)}/${unit}`}{" "}
      until you cancel. You can cancel anytime from Settings &gt; Billing; you
      keep your benefits until the end of the period you paid for.
    </p>
  );
}

export default function OrderSummary({
  plan,
  className = "",
}: {
  plan: CheckoutPlan;
  className?: string;
}) {
  const { dueToday, regular, discountPercent, hasDiscount, saving, unit } =
    pricingOf(plan);

  return (
    <div className={`p-6 md:p-8 rounded-xl ${className}`}>
      <h2 className="text-2xl font-semibold text-headerColor mb-3">
        Order Summary
      </h2>
      <div className="w-full h-px bg-borderColor mb-6" />

      <div className="flex justify-between items-start mb-6">
        <div>
          <p className="text-base lg:text-lg font-bold text-headerColor">
            {plan.name}
          </p>
          <p className="text-sm text-grayColor1 mt-0.5">
            Billed {plan.billing_cycle === "yearly" ? "yearly" : "monthly"}
          </p>
        </div>
        <span className="text-base lg:text-lg font-semibold text-headerColor">
          {formatUsd(regular)}/{unit}
        </span>
      </div>

      {hasDiscount && (
        <>
          <div className="w-full h-px bg-borderColor mb-6" />
          <div className="flex justify-between text-base mb-6">
            <span className="font-semibold text-emerald-600">
              Discount ({discountPercent}%, first {unit})
            </span>
            <span className="font-semibold text-emerald-600">
              -{formatUsd(saving)}
            </span>
          </div>
        </>
      )}

      <div className="w-full h-px bg-borderColor mb-6" />

      <div className="flex justify-between items-start">
        <p className="text-base font-semibold text-headerColor">Due today</p>
        <div className="text-right">
          <span className="text-2xl font-bold text-headerColor">
            {formatUsd(dueToday)}
          </span>
          {hasDiscount && (
            <p className="text-xs font-medium text-emerald-600">
              You save {formatUsd(saving)}
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm text-grayColor1">
        Then {formatUsd(regular)}/{unit}, renews automatically.
      </p>
    </div>
  );
}

/** Shown instead of the checkout when the plan cannot be bought on the web. */
export function PlanUnavailable({ message }: { message: string }) {
  return (
    <div className="w-full max-w-xl mx-auto py-16 px-4 text-center">
      <p className="text-lg font-semibold text-headerColor mb-2">
        This plan isn&apos;t available
      </p>
      <p className="text-sm text-grayColor1 mb-6">{message}</p>
      <Link
        href="/mu/subscription"
        className="inline-block px-4 py-2 bg-primaryColor text-white rounded-md text-sm font-medium"
      >
        See all plans
      </Link>
    </div>
  );
}

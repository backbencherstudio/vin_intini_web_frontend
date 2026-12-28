import Link from "next/link";
import { HiBadgeCheck } from "react-icons/hi";

const CrossIcon = () => (
  <svg
    className="w-4 h-4 text-red-500 inline-block"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
);

const getContrastTextColor = (hex?: string) => {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return "#ffffff";
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68 ? "#170F49" : "#ffffff";
};

/**
 * What a member gets without a plan, by feature label (labels come from the plans API).
 * Keep in step with the backend: Basic members message their connections only (direct
 * messaging to anyone is paid), and cannot apply to jobs, publish, boost or run a company page.
 */
const BASIC_PLAN_FEATURES: Record<string, boolean> = {
  "Company Profile": false,
  "Build Your Network": true,
  "Join Collaboration Groups": true,
  // Basic members message the people they are connected with; messaging anyone is paid.
  "Direct messaging with connections": true,
  "Direct messaging with all platform users": false,
  "Posts, Articles, Photos, Videos": true,
  // Basic sees only how many people viewed their profile; who viewed needs a paid plan.
  "See Who Viewed Your Profile": false,
  "Job Applications (Submit CV/Resume)": false,
  "Job Applications (Receive CV/Resume)": false,
  "Connect with Organizations": true,
  "Product Advertisement": false,
};

/** A free "Basic" card with the same feature rows as the paid plans, so they line up. */
const buildBasicPlan = (plans) => ({
  id: "basic",
  name: "Basic",
  billing_rate: "0",
  short_description:
    "Get started for free: build your network, message your connections, join collaboration groups, share posts and follow organizations.",
  // With no paid plan to line up with, list the Basic features in their own order.
  features: (plans[0]?.features ?? Object.keys(BASIC_PLAN_FEATURES).map((key) => ({ key }))).map(
    (item) => ({
      key: item.key,
      value: BASIC_PLAN_FEATURES[item.key] ?? false,
    }),
  ),
});

const PlansComingSoon = () => (
  <div className="text-center py-6">
    <p className="text-headerColor text-lg font-semibold">
      Premium and Industry Pro plans are coming soon.
    </p>
    <p className="mt-1 text-descriptionColor text-sm">
      You can keep using Mind Unite for free in the meantime.
    </p>
  </div>
);

export default function SubscriptionCards({
  plans,
  billingCycle,
  showBasicPlan = true,
  planHref = (plan) => `/mu/subscription/${plan.id}`,
  onPlanSelect,
  basicCta,
  compact = false,
}: {
  plans: any[];
  billingCycle?: string;
  showBasicPlan?: boolean;
  /** Where a paid plan's price button goes (the home page sends visitors to sign up). */
  planHref?: (plan: any) => string;
  /** Home page only: the subscription page renders these cards on the server, where a click handler cannot go. */
  onPlanSelect?: (plan: any) => void;
  /** Turns the Basic card's "Free" box into a link, e.g. "Join for Free" on the home page. */
  basicCta?: { label: string; href: string };
  /**
   * Tighter cards (home page): smaller rows and a narrower grid. The cards share their rows
   * (CSS subgrid), so the tops of a row are as tall as its longest description and the price
   * buttons and feature rows line up without cutting any text.
   */
  compact?: boolean;
}) {
  const renderValue = (val) => {
    if (typeof val === "boolean") {
      return val ? (
        <HiBadgeCheck className={`text-primaryColor ${compact ? "text-lg" : "text-xl"}`} />
      ) : (
        <CrossIcon />
      );
    }
    return <span className="text-gray-700 text-xs font-medium">{val}</span>;
  };

  if (!plans.length && !showBasicPlan) {
    return <PlansComingSoon />;
  }

  const cards = showBasicPlan ? [buildBasicPlan(plans), ...plans] : plans;
  // Compact grid: one column per card up to three, so one or two cards sit in the middle.
  const compactGrid =
    cards.length === 1
      ? "max-w-sm grid-cols-1"
      : cards.length === 2
        ? "max-w-3xl grid-cols-1 md:grid-cols-2"
        : "max-w-6xl grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="w-full pt-3">
      {!plans.length && <PlansComingSoon />}
      <div
        className={
          compact
            ? `mx-auto grid gap-x-5 ${compactGrid}`
            : "flex flex-wrap justify-center items-stretch gap-6"
        }
      >
        {cards.map(
          (plan, index, list) => {
            // Two columns (tablet) with an odd count: centre the last card instead of leaving it on the left.
            const centreLast =
              compact && list.length > 2 && list.length % 2 === 1 && index === list.length - 1;
            const isFree = parseFloat(plan.billing_rate) === 0;
            const discount = Number(plan.discount_percent) || 0;
            const badgeColor =
              plan.badge_color && /^#[0-9A-Fa-f]{6}$/.test(plan.badge_color)
                ? plan.badge_color
                : undefined;
            const badgeTextColor = badgeColor
              ? getContrastTextColor(badgeColor)
              : undefined;

            return (
              <div
                key={plan.id}
                className={`relative bg-white border border-borderColor rounded-2xl hover:shadow-md ${
                  compact
                    ? // mb instead of a row gap: a subgrid would put the gap inside the card too.
                      `row-span-2 mb-5 grid grid-rows-subgrid gap-y-0 ${
                        centreLast
                          ? "md:max-lg:col-span-2 md:max-lg:w-[calc(50%-10px)] md:max-lg:justify-self-center"
                          : ""
                      }`
                    : "flex flex-col w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
                }`}
              >
                {discount > 0 && (
                  <div
                    className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primaryColor px-3.5 py-0.5 text-xs font-bold leading-[160%] text-white shadow-xs"
                    style={
                      badgeColor
                        ? { backgroundColor: badgeColor, color: badgeTextColor }
                        : undefined
                    }
                  >
                    Save {discount}%
                  </div>
                )}
                <div
                  className={`text-center border-b border-borderColor flex flex-col justify-between ${
                    compact ? "p-5" : "p-6 sm:min-h-[268px]"
                  }`}
                >
                  <div>
                    <h3
                      className={`font-bold text-headerColor ${
                        compact ? "text-lg md:text-xl" : "text-xl md:text-2xl"
                      }`}
                    >
                      {plan.name}
                    </h3>
                    {plan.short_description && (
                      <p className="mt-2.5 mb-4 text-xs sm:text-sm leading-relaxed text-descriptionColor">
                        {plan.short_description}
                      </p>
                    )}
                    {!plan.short_description && <div className="mb-4" />}
                  </div>

                  {isFree && basicCta ? (
                    <Link
                      className="w-full py-2.5 px-4 block border border-primaryColor text-primaryColor font-semibold rounded-lg text-sm hover:bg-primaryColor hover:text-white transition-colors"
                      href={basicCta.href}
                    >
                      <span className="text-base md:text-lg lg:text-xl font-semibold">
                        {basicCta.label}
                      </span>
                    </Link>
                  ) : isFree ? (
                    <div className="w-full py-2.5 px-4 border border-primaryColor text-headerColor rounded-lg text-sm">
                      <span className="text-base md:text-lg lg:text-xl font-semibold">
                        Free
                      </span>
                    </div>
                  ) : (
                    <Link
                      className="w-full py-2.5 px-4 block border border-transparent hover:shadow-md bg-primaryColor text-white font-semibold rounded-lg text-sm hover:opacity-95 transition-opacity"
                      href={planHref(plan)}
                      onClick={onPlanSelect ? () => onPlanSelect(plan) : undefined}
                    >
                      <div className="flex items-baseline justify-center gap-2">
                        {discount > 0 &&
                          plan.original_billing_rate &&
                          Number(plan.original_billing_rate) >
                            Number(plan.billing_rate) && (
                            <span className="text-xs md:text-sm line-through opacity-75">
                              ${plan.original_billing_rate}
                            </span>
                          )}
                        <div>
                          <span className="text-base md:text-lg lg:text-xl font-semibold">
                            ${plan.billing_rate}
                          </span>
                          <span className="text-sm font-normal opacity-90 capitalize">
                            /
                            {plan.billing_cycle === "monthly"
                              ? "Month"
                              : "Year"}
                          </span>
                        </div>
                      </div>
                    </Link>
                  )}
                  {!isFree &&
                    discount > 0 &&
                    Number(plan.original_billing_rate) >
                      Number(plan.billing_rate) && (
                      <p className="mt-2 text-xs text-descriptionColor">
                        First {plan.billing_cycle === "monthly" ? "month" : "year"}{" "}
                        only, then ${plan.original_billing_rate}/
                        {plan.billing_cycle === "monthly" ? "month" : "year"}
                      </p>
                    )}
                </div>

                <div className="divide-y divide-borderColor flex-1">
                  {plan.features?.map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between hover:bg-slate-50 transition-colors text-left ${
                        compact ? "px-4 py-2.5" : "px-5 py-3.5"
                      }`}
                    >
                      <span
                        className={`font-medium text-headerColor pr-3 ${
                          compact ? "text-sm" : "text-sm md:text-base"
                        }`}
                      >
                        {item.key}
                      </span>
                      <div className="shrink-0 flex items-center justify-center">
                        {renderValue(item.value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          },
        )}
      </div>
    </div>
  );
}

import { getToken } from "@/lib/token";
import SubscriptionFilter from "../_component/SubscriptionFilter";
import SubscriptionCards from "../_component/SubscriptionPricingTable";

async function Page({
  searchParams,
}: {
  searchParams: Promise<{ billing?: string; plan_type?: string }>;
}) {
  const { billing, plan_type } = await searchParams;
  // The filter shows Monthly selected when the link names no cycle; ask for the same plans.
  const billingCycle = billing === "yearly" ? "yearly" : "monthly";

  const token = await getToken();
  const data = await (async () => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/plans?billing_cycle=${billingCycle}&plan_type=${plan_type ? plan_type : ""}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        },
      );

      if (!res.ok) {
        console.error("API failed:", res.status, res.statusText);
        return null;
      }

      return res.json();
    } catch (error) {
      console.log(error, "error=====");
      return null;
    }
  })();

  const plans = data?.data?.plans || [];
  return (
    <div className="my-4 md:my-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold text-headerColor text-center">
          Choose your subscription plan
        </h1>
        <div>
          <SubscriptionFilter />
        </div>
      </div>
      <SubscriptionCards
        plans={plans}
        billingCycle={billingCycle}
        showBasicPlan={!plan_type}
      />
    </div>
  );
}

export default Page;

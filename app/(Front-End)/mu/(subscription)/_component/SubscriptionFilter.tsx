"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BillingToggle, { BillingCycle } from "./BillingToggle";

function SubscriptionFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const billingCycle: BillingCycle =
    searchParams.get("billing") === "yearly" ? "yearly" : "monthly";
  const setBillingCycle = (cycle: BillingCycle) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("billing", cycle);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };
  return (
    <div className="mt-4 mb-8 flex justify-center">
      <BillingToggle value={billingCycle} onChange={setBillingCycle} />
    </div>
  );
}

export default SubscriptionFilter;

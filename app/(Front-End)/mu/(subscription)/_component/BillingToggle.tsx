"use client";

export type BillingCycle = "monthly" | "yearly";

/** Monthly / Annual switch, shared by the subscription page and the home page's pricing. */
export default function BillingToggle({
  value,
  onChange,
  yearlySaving,
}: {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
  /** Shown beside "Annual Billing", e.g. "Save 20%". */
  yearlySaving?: string;
}) {
  const tab = (cycle: BillingCycle, label: string, extra?: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={value === cycle}
      onClick={() => onChange(cycle)}
      className={`cursor-pointer rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
        value === cycle
          ? "bg-primaryColor text-white shadow-xs"
          : "text-descriptionColor hover:text-headerColor"
      }`}
    >
      {label}
      {extra && (
        <span
          className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
            value === cycle ? "bg-white/20 text-white" : "bg-primaryColor/10 text-primaryColor"
          }`}
        >
          {extra}
        </span>
      )}
    </button>
  );

  return (
    <div
      role="tablist"
      aria-label="Billing cycle"
      className="inline-flex items-center rounded-xl border border-borderColor bg-gray-50 p-1.5 shadow-xs"
    >
      {tab("monthly", "Monthly Billing")}
      {tab("yearly", "Annual Billing", yearlySaving)}
    </div>
  );
}

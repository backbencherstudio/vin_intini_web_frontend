"use client";

import DynamicTable from "@/components/reusable/DynamicTable";
import Pagination from "@/components/reusable/Pagination";
import {
  useGetAllBilingHistoryQuery,
  useLazyGetBillingReceiptQuery,
} from "@/feature/slice/settingSlice";
import {
  useGetSubscriptionStatusQuery,
  useCancelSubscriptionMutation,
  useResumeSubscriptionMutation,
  useGetSubscriptionCardQuery,
} from "@/feature/slice/subscriptionSlice";
import UpdateCardModal from "./UpdateCardModal";
import dayjs from "dayjs";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  AlertCircle,
  ExternalLink,
  Smartphone,
} from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

export interface PlanInfo {
  id?: number;
  name?: string;
  plan_type?: string;
  billing_cycle?: string;
  billing_rate?: number;
  badge_color?: string;
}

export interface PackageInfo {
  id?: number;
  name?: string;
  duration_days?: number;
  is_custom?: boolean;
}

export interface ProductInfo {
  id?: number;
  product_id?: string;
  name?: string;
  product_name?: string;
  slug?: string;
  image?: string;
}

export interface BillingHistoryItem {
  id: number;
  type?: string;
  invoice_no?: string;
  transaction_id?: string;
  status?: string;
  payment_status?: string;
  plan?: PlanInfo;
  issue_date?: string;
  due_date?: string;
  payment_date?: string;
  payment_date_formatted?: string;
  payment_method?: string;
  card_brand?: string;
  card_last4?: string;
  amount?: number;
  currency?: string;
  duration_days?: number;
  amount_formatted?: string;
  duration_formatted?: string;
  amount_duration_formatted?: string;
  package?: PackageInfo;
  product?: ProductInfo;
  receipt_url?: string | null;
  period_start?: string;
  period_end?: string;
  payment_platform?: "stripe" | "app_store" | "play_store" | "app_store_other";
  refunded_amount?: number;
  has_receipt?: boolean;
  boost_period?: {
    starts_at?: string;
    ends_at?: string;
    campaign_status?: string;
  };
}

// Brand icon component
const CardBrandIcon = ({
  brand,
  rawMethod,
}: {
  brand?: string;
  rawMethod?: string;
}) => {
  const normalized = `${brand || ""} ${rawMethod || ""}`.toLowerCase();

  if (normalized.includes("visa")) {
    return (
      <span className="font-black italic text-blueColor text-xs tracking-tight select-none font-sans">
        VISA
      </span>
    );
  }

  if (normalized.includes("master") || normalized.includes("mc")) {
    return (
      <span className="inline-flex items-center shrink-0">
        <svg
          className="w-5 h-3.5"
          viewBox="0 0 24 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="7" cy="8" r="7" fill="#EB001B" />
          <circle cx="17" cy="8" r="7" fill="#F79E1B" fillOpacity="0.95" />
        </svg>
      </span>
    );
  }

  if (
    normalized.includes("amex") ||
    normalized.includes("american") ||
    normalized.includes("express")
  ) {
    return (
      <span className="bg-blueColor text-whiteColor text-[7px] font-extrabold px-1 py-0.5 rounded leading-tight text-center uppercase tracking-tighter inline-block shrink-0 select-none">
        <span className="block leading-none">AMERICAN</span>
        <span className="block leading-none">EXPRESS</span>
      </span>
    );
  }

  return <CreditCard className="w-4 h-4 text-grayColor1 shrink-0" />;
};

const CYCLE_LABEL: Record<string, string> = {
  monthly: "month",
  yearly: "year",
  weekly: "week",
};

const formatMoney = (amount?: number, currency?: string) => {
  const value = Number(amount || 0);
  if (!currency || currency.toLowerCase() === "usd") return `$${value.toFixed(2)}`;
  return `${value.toFixed(2)} ${currency.toUpperCase()}`;
};

// One badge for every payment state, so both tabs read the same way.
const PaymentStatusBadge = ({ row }: { row: BillingHistoryItem }) => {
  const status = (row.payment_status || row.status || "").toLowerCase();
  const base =
    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";

  if (status === "succeeded" || status === "paid" || status === "completed") {
    return (
      <span className={`${base} border-lightGreenColor bg-lightGreenColor/40 text-lightGreenColor2`}>
        <CheckCircle2 className="h-3.5 w-3.5" />
        Paid
      </span>
    );
  }
  if (status === "refunded" || status === "partially_refunded") {
    return (
      <span className={`${base} border-borderColor bg-sectionColor text-descriptionColor`}>
        {status === "refunded" ? "Refunded" : "Partially refunded"}
      </span>
    );
  }
  if (status === "failed" || status === "expired" || status === "unpaid") {
    return (
      <span className={`${base} border-redColor/30 bg-redColor/10 text-redColor`}>
        {status === "failed" ? "Failed" : row.status || "Expired"}
      </span>
    );
  }
  return (
    <span className={`${base} border-orengeColor/30 bg-orengeColor/10 text-orengeColor capitalize`}>
      {row.status || "Pending"}
    </span>
  );
};

export default function BillingHistoryPage() {
  const [activeTab, setActiveTab] = useState<"subscription" | "boosting">("subscription");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const { data: statusResponse, refetch: refetchStatus } =
    useGetSubscriptionStatusQuery(undefined);
  const [cancelSubscription, { isLoading: isCancelingSub }] =
    useCancelSubscriptionMutation();
  const [resumeSubscription, { isLoading: isResumingSub }] =
    useResumeSubscriptionMutation();
  const [fetchReceipt] = useLazyGetBillingReceiptQuery();
  const [openingReceiptId, setOpeningReceiptId] = useState<number | null>(null);

  const activeSubscription = statusResponse?.data?.isActive
    ? statusResponse.data
    : null;
  // A failed renewal whose grace days are over: the plan is paused until a card pays it.
  const pausedForPayment = activeSubscription
    ? null
    : statusResponse?.data?.paymentIssue ?? null;
  const subscriptionId =
    activeSubscription?.id ??
    activeSubscription?.subscription_id ??
    pausedForPayment?.subscription_id;
  const isCardBilled =
    !!activeSubscription &&
    activeSubscription.platform === "stripe" &&
    !activeSubscription.isComplimentary;
  // A renewal is unpaid (in grace or paused): canceling ends it now, a new card pays it now.
  const isRenewalUnpaid = !!activeSubscription?.accessUntil || !!pausedForPayment;
  // App Store / Google Play bill these: the member fixes payment or cancels in the store, not here.
  const isStoreBilled = activeSubscription?.platform === "revenuecat";
  const isStorePaused = pausedForPayment?.platform === "revenuecat";
  const storeOf = (store?: string | null) =>
    store === "PLAY_STORE" ? "Google Play" : "the App Store";
  const storeTitleOf = (store?: string | null) =>
    store === "PLAY_STORE" ? "Google Play" : "App Store";

  const [cardModal, setCardModal] = useState<{ chargesNow: boolean } | null>(null);
  const { data: cardResponse } = useGetSubscriptionCardQuery(subscriptionId, {
    skip: !isCardBilled || !subscriptionId,
  });
  const currentCard = cardResponse?.data?.card;

  const handleCancelSubscription = async () => {
    const subId = subscriptionId;
    if (!subId) return;
    try {
      const res = await cancelSubscription(subId).unwrap();
      toast.success(res?.message || "Subscription canceled successfully.");
      setShowCancelModal(false);
      refetchStatus();
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to cancel subscription.");
    }
  };

  const handleResumeSubscription = async () => {
    const subId =
      activeSubscription?.id ?? activeSubscription?.subscription_id;
    if (!subId) return;
    try {
      const res = await resumeSubscription(subId).unwrap();
      toast.success(res?.message || "Your subscription will renew as usual.");
      refetchStatus();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to resume subscription.");
    }
  };

  const handleOpenReceipt = async (row: BillingHistoryItem) => {
    // Open the tab inside the click, before the request, or popup blockers stop it.
    const receiptWindow = window.open("", "_blank");
    setOpeningReceiptId(row.id);
    try {
      const res = await fetchReceipt(row.id).unwrap();
      if (receiptWindow) {
        receiptWindow.opener = null;
        receiptWindow.location.href = res.data.url;
      } else {
        window.location.href = res.data.url;
      }
    } catch (err: any) {
      receiptWindow?.close();
      toast.error(err?.data?.message || "Could not open the receipt.");
    } finally {
      setOpeningReceiptId(null);
    }
  };

  // The API pages with per_page.
  const { data, isLoading, isError, refetch } = useGetAllBilingHistoryQuery({
    type: activeTab,
    page,
    per_page: pageSize,
  });

  const billingList: BillingHistoryItem[] = useMemo(() => {
    if (Array.isArray(data?.data)) {
      return data.data;
    }
    return [];
  }, [data]);

  const pagination = data?.pagination || {
    current_page: page,
    last_page: 1,
    per_page: pageSize,
    total: billingList.length,
  };

  const handleTabChange = (newTab: "subscription" | "boosting") => {
    setActiveTab(newTab);
    setPage(1);
  };

  const getMaskedCardNumber = (row: BillingHistoryItem) => {
    if (row.card_last4) {
      return `•••• ${row.card_last4}`;
    }
    if (row.payment_method) {
      const lastFour = row.payment_method.match(/(\d{4})\s*$/)?.[1];
      if (lastFour) return `•••• ${lastFour}`;
      return row.payment_method.replace(/\*{2,}/g, "••••").trim();
    }
    return "-";
  };

  const renderPaymentMethod = (row: BillingHistoryItem) => {
    if (row.payment_platform && row.payment_platform !== "stripe") {
      return (
        <div className="flex items-center gap-2 py-3 px-3 text-sm text-descriptionColor whitespace-nowrap">
          <Smartphone className="w-4 h-4 text-grayColor1 shrink-0" />
          {row.payment_method}
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2.5 py-3 px-3 text-sm text-descriptionColor whitespace-nowrap">
        <CardBrandIcon brand={row.card_brand} rawMethod={row.payment_method} />
        <span className="font-normal text-descriptionColor tracking-wider text-xs sm:text-sm">
          {getMaskedCardNumber(row)}
        </span>
      </div>
    );
  };

  const receiptColumn = {
    label: "Receipt",
    accessor: "has_receipt",
    position: "justify-center",
    width: "90px",
    formatter: (_: any, row: BillingHistoryItem) => (
      <div className="flex items-center justify-center py-3 px-3">
        {row.has_receipt ? (
          <button
            type="button"
            onClick={() => handleOpenReceipt(row)}
            disabled={openingReceiptId === row.id}
            aria-label={`Open receipt ${row.invoice_no ?? ""}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primaryColor hover:underline disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {openingReceiptId === row.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
            View
          </button>
        ) : (
          <span
            className="text-sm text-grayColor1"
            title={
              row.payment_platform && row.payment_platform !== "stripe"
                ? "Your receipt is in your App Store or Google Play account"
                : undefined
            }
          >
            —
          </span>
        )}
      </div>
    ),
  };

  // -------------------------------------------------------------
  // 1. Subscription Columns
  // -------------------------------------------------------------
  const subscriptionColumns = [
    {
      label: "Invoice No.",
      accessor: "invoice_no",
      position: "justify-start",
      width: "110px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="py-3 px-3 text-left text-sm font-medium text-headerColor whitespace-nowrap">
          {row.invoice_no || `#MU${String(row.id).padStart(6, "0")}`}
        </div>
      ),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "110px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="flex items-center justify-center py-3 px-3">
          <PaymentStatusBadge row={row} />
        </div>
      ),
    },
    {
      label: "Plan",
      accessor: "plan",
      position: "justify-center",
      width: "105px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="flex items-center justify-center py-3 px-3">
          <div className="flex flex-col items-center gap-1">
            <span className="inline-flex items-center justify-center rounded-full border border-borderColor bg-sectionColor px-3 py-1 text-xs font-medium text-descriptionColor whitespace-nowrap">
              {row.plan?.name || row.package?.name || "Premium"}
            </span>
            {row.plan?.billing_cycle && (
              <span className="text-[11px] text-grayColor1 capitalize">
                {row.plan.billing_cycle}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      label: "Paid On",
      accessor: "issue_date",
      position: "justify-start",
      width: "110px",
      formatter: (val: string, row: BillingHistoryItem) => {
        const dateVal = val || row.payment_date;
        return (
          <div className="py-3 px-3 text-left">
            <p className="text-sm font-medium text-headerColor whitespace-nowrap">
              {dateVal ? dayjs(dateVal).format("DD MMM YYYY") : "-"}
            </p>
            <p className="text-xs text-descriptionColor whitespace-nowrap mt-0.5">
              {dateVal ? dayjs(dateVal).format("hh:mm A") : ""}
            </p>
          </div>
        );
      },
    },
    {
      label: "Billing Period",
      accessor: "period_end",
      position: "justify-start",
      width: "170px",
      formatter: (_: any, row: BillingHistoryItem) => {
        const start = row.period_start || row.issue_date;
        const end = row.period_end || row.due_date;
        if (!start || !end) return <div className="py-3 px-3 text-sm">-</div>;
        const sameYear = dayjs(start).year() === dayjs(end).year();
        return (
          <div className="py-3 px-3 text-left text-sm text-headerColor whitespace-nowrap">
            {dayjs(start).format(sameYear ? "DD MMM" : "DD MMM YYYY")} –{" "}
            {dayjs(end).format("DD MMM YYYY")}
          </div>
        );
      },
    },
    {
      label: "Payment Method",
      accessor: "payment_method",
      position: "justify-start",
      width: "160px",
      formatter: (_: any, row: BillingHistoryItem) => renderPaymentMethod(row),
    },
    {
      label: "Amount",
      accessor: "amount",
      position: "justify-start",
      width: "120px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="py-3 px-3 text-sm whitespace-nowrap text-left">
          <p className="font-semibold text-headerColor">
            {formatMoney(row.amount, row.currency)}
          </p>
          {Number(row.refunded_amount) > 0 && (
            <p className="text-xs text-descriptionColor mt-0.5">
              {formatMoney(row.refunded_amount, row.currency)} refunded
            </p>
          )}
        </div>
      ),
    },
    receiptColumn,
  ];

  // -------------------------------------------------------------
  // 2. Boosting Columns (New Design from Image)
  // -------------------------------------------------------------
  const boostingColumns = [
    {
      label: "Invoice No.",
      accessor: "invoice_no",
      position: "justify-start",
      width: "120px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="py-3 px-3 text-left text-sm font-medium text-headerColor whitespace-nowrap">
          {row.invoice_no || `#MU${String(row.id).padStart(6, "0")}`}
        </div>
      ),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "110px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="flex items-center justify-center py-3 px-3">
          <PaymentStatusBadge row={row} />
        </div>
      ),
    },
    {
      label: "Product ID",
      accessor: "product_id",
      position: "justify-start",
      width: "120px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="py-3 px-3 text-left w-30">
          <div className="inline-block rounded-md border border-primaryColor/20 bg-primaryColor/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-primaryColor">
            {row.product?.product_id || `#${row.id}`}
          </div>
          <p
            className="text-xs text-descriptionColor font-medium truncate  mt-1"
            title={row.product?.product_name || row.product?.name}
          >
            {row.product?.product_name || row.product?.name || "Product"}
          </p>
        </div>
      ),
    },
    {
      label: "Package",
      accessor: "package",
      position: "justify-center",
      width: "140px",
      formatter: (_: any, row: BillingHistoryItem) => (
        <div className="flex items-center justify-center py-3 px-3">
          <span className="inline-flex items-center rounded-full border border-borderColor bg-sectionColor px-3 py-1 text-xs font-medium text-descriptionColor whitespace-nowrap">
            {row.package?.name || "Standard Boost"}
          </span>
        </div>
      ),
    },
    {
      label: "Payment Date",
      accessor: "payment_date",
      position: "justify-start",
      width: "120px",
      formatter: (_: any, row: BillingHistoryItem) => {
        const dateVal = row.payment_date;
        return (
          <div className="py-3 px-3 text-left">
            <p className="text-sm font-medium text-headerColor whitespace-nowrap">
              {dateVal ? dayjs(dateVal).format("DD MMM YYYY") : "-"}
            </p>
            <p className="text-xs text-descriptionColor whitespace-nowrap mt-0.5">
              {dateVal ? dayjs(dateVal).format("hh:mm A") : ""}
            </p>
          </div>
        );
      },
    },
    {
      label: "Payment Method",
      accessor: "payment_method",
      position: "justify-start",
      width: "160px",
      formatter: (_: any, row: BillingHistoryItem) => renderPaymentMethod(row),
    },
    {
      label: "Amount/Duration",
      accessor: "amount",
      position: "justify-start",
      width: "150px",
      formatter: (_: any, row: BillingHistoryItem) => {
        const displayVal =
          row.amount_duration_formatted ||
          (row.duration_days
            ? `${row.amount_formatted || `$${Number(row.amount || 0).toFixed(2)}`} / ${row.duration_formatted || `${row.duration_days} days`}`
            : `${row.amount_formatted || `$${Number(row.amount || 0).toFixed(2)}`}`);

        return (
          <div className="py-3 px-3 text-sm text-left whitespace-nowrap font-medium text-headerColor">
            {displayVal}
          </div>
        );
      },
    },
    receiptColumn,
  ];

  const columns = activeTab === "subscription" ? subscriptionColumns : boostingColumns;

  return (
    <div className="w-full space-y-6 pb-12">
      {/* ----------------- Top Header Section ----------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-borderColor min-h-[66px] pb-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor leading-tight">
            Billing History
          </h1>
          <p className="text-sm text-descriptionColor mt-1 font-normal">
            Review your billing history and manage your invoices.
          </p>
        </div>
      </div>

      {/* ----------------- Active Subscription Banner (if active) ----------------- */}
      {activeSubscription && (
        <div className="rounded-2xl border border-borderColor bg-gradient-to-r from-cyan-50/70 via-sky-50/40 to-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                {activeSubscription.accessUntil ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-700">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    Payment failed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primaryColor/10 px-3 py-1 text-xs font-semibold text-primaryColor">
                    <span className="h-2 w-2 rounded-full bg-primaryColor animate-pulse" />
                    {activeSubscription.isComplimentary
                      ? "Complimentary"
                      : activeSubscription.willRenew
                        ? "Active Subscription"
                        : "Canceling"}
                  </span>
                )}
                <h3 className="text-lg sm:text-xl font-bold text-headerColor">
                  {activeSubscription.isComplimentary
                    ? (activeSubscription.plan?.name || "Premium").replace(
                        /\s+(monthly|yearly)$/i,
                        "",
                      )
                    : activeSubscription.plan?.name || "Premium Plan"}
                </h3>
              </div>
              {activeSubscription.isComplimentary ? (
                <p className="text-sm text-descriptionColor">
                  Free, from the Mind Unite team •{" "}
                  {activeSubscription.expiresAt
                    ? `Access until ${dayjs(activeSubscription.expiresAt).format("MMM DD, YYYY")}`
                    : "No end date"}
                </p>
              ) : activeSubscription.accessUntil && isStoreBilled ? (
                <p className="text-sm text-red-700 max-w-xl">
                  Your last renewal payment in{" "}
                  {storeOf(activeSubscription.store)} didn&apos;t go through.
                  You keep your benefits until{" "}
                  {dayjs(activeSubscription.accessUntil).format("MMM DD, YYYY")}{" "}
                  while {storeOf(activeSubscription.store)} tries again. Update
                  your payment method in your{" "}
                  {storeTitleOf(activeSubscription.store)} account to keep your
                  plan.
                </p>
              ) : activeSubscription.accessUntil ? (
                <p className="text-sm text-red-700 max-w-xl">
                  Your last renewal payment didn&apos;t go through. You keep
                  your benefits until{" "}
                  {dayjs(activeSubscription.accessUntil).format("MMM DD, YYYY")}{" "}
                  while we retry your card. Update your card to pay now and
                  keep your plan.
                </p>
              ) : (
              <p className="text-sm text-descriptionColor">
                {formatMoney(Number(activeSubscription.plan?.billing_rate ?? 0))} /{" "}
                {CYCLE_LABEL[activeSubscription.plan?.billing_cycle ?? "monthly"] ??
                  activeSubscription.plan?.billing_cycle}
                {activeSubscription.expiresAt && (
                  <>
                    {" "}
                    •{" "}
                    {activeSubscription.willRenew
                      ? `Renews on ${dayjs(activeSubscription.expiresAt).format("MMM DD, YYYY")}`
                      : `Access ends on ${dayjs(activeSubscription.expiresAt).format("MMM DD, YYYY")}`}
                  </>
                )}
              </p>
              )}
              {isCardBilled && currentCard && (
                <p className="flex items-center gap-2 text-xs text-descriptionColor pt-1">
                  <CardBrandIcon brand={currentCard.brand} />
                  <span className="tracking-wider">•••• {currentCard.last4}</span>
                  {currentCard.exp_month && currentCard.exp_year && (
                    <span>
                      · Expires {String(currentCard.exp_month).padStart(2, "0")}/
                      {String(currentCard.exp_year).slice(-2)}
                    </span>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isCardBilled && (
                <button
                  type="button"
                  onClick={() => setCardModal({ chargesNow: isRenewalUnpaid })}
                  className={
                    isRenewalUnpaid
                      ? "rounded-full bg-primaryColor px-4 py-2 text-xs sm:text-sm font-semibold text-whiteColor hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                      : "rounded-full border border-borderColor px-4 py-2 text-xs sm:text-sm font-semibold text-headerColor hover:bg-bgColor transition-colors cursor-pointer whitespace-nowrap"
                  }
                >
                  {isRenewalUnpaid ? "Update card and pay" : "Update card"}
                </button>
              )}
              {activeSubscription.isComplimentary ? (
                <p className="max-w-xs text-xs text-descriptionColor sm:text-right">
                  Given to you at no charge, so there is nothing to pay or
                  cancel. When it ends, your account returns to Basic.
                </p>
              ) : isStoreBilled ? (
                <div className="flex max-w-xs flex-col gap-2 sm:items-end">
                  <p className="text-xs text-descriptionColor sm:text-right">
                    Billed by {storeOf(activeSubscription.store)}. Manage or
                    cancel it in your {storeTitleOf(activeSubscription.store)}{" "}
                    subscription settings.
                  </p>
                  {activeSubscription.manageUrl && (
                    <a
                      href={activeSubscription.manageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        activeSubscription.accessUntil
                          ? "rounded-full bg-primaryColor px-4 py-2 text-xs sm:text-sm font-semibold text-whiteColor hover:opacity-90 transition-opacity whitespace-nowrap"
                          : "rounded-full border border-borderColor px-4 py-2 text-xs sm:text-sm font-semibold text-headerColor hover:bg-bgColor transition-colors whitespace-nowrap"
                      }
                    >
                      Open {storeTitleOf(activeSubscription.store)} subscriptions
                    </a>
                  )}
                </div>
              ) : activeSubscription.willRenew ? (
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="rounded-full border border-redColor/40 px-4 py-2 text-xs sm:text-sm font-semibold text-redColor hover:bg-redColor/10 transition-colors cursor-pointer"
                >
                  Cancel Subscription
                </button>
              ) : (
                <>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
                    Won&apos;t renew
                  </span>
                  <button
                    type="button"
                    onClick={handleResumeSubscription}
                    disabled={isResumingSub}
                    className="rounded-full bg-primaryColor px-4 py-2 text-xs sm:text-sm font-semibold text-whiteColor hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {isResumingSub ? "Resuming..." : "Keep Subscription"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ----------------- Paused for payment (grace days over) ----------------- */}
      {pausedForPayment && (
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-700">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  Paused
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-headerColor">
                  {pausedForPayment.plan || "Your plan"}
                </h3>
              </div>
              {isStorePaused ? (
                <p className="text-sm text-red-700 max-w-xl">
                  Your renewal payment in {storeOf(pausedForPayment.store)}{" "}
                  didn&apos;t go through, so your premium features are paused.
                  Update your payment method in your{" "}
                  {storeTitleOf(pausedForPayment.store)} account to turn them
                  back on. If you no longer want the plan, cancel it there so{" "}
                  {storeOf(pausedForPayment.store)} stops trying to charge you.
                </p>
              ) : (
              <p className="text-sm text-red-700 max-w-xl">
                Your renewal payment
                {pausedForPayment.amount
                  ? ` of ${formatMoney(Number(pausedForPayment.amount))}`
                  : ""}{" "}
                didn&apos;t go through, so your premium features are paused.
                Update your card to pay and turn them back on, or cancel the
                plan and nothing more will be charged.
              </p>
              )}
            </div>
            {isStorePaused ? (
              pausedForPayment.manageUrl && (
                <a
                  href={pausedForPayment.manageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-primaryColor px-4 py-2 text-xs sm:text-sm font-semibold text-whiteColor hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Open {storeTitleOf(pausedForPayment.store)} subscriptions
                </a>
              )
            ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setCardModal({ chargesNow: true })}
                className="rounded-full bg-primaryColor px-4 py-2 text-xs sm:text-sm font-semibold text-whiteColor hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                Update card and pay
              </button>
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="rounded-full border border-redColor/40 px-4 py-2 text-xs sm:text-sm font-semibold text-redColor hover:bg-redColor/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel Subscription
              </button>
            </div>
            )}
          </div>
        </div>
      )}

      {cardModal && subscriptionId && (
        <UpdateCardModal
          subscriptionId={subscriptionId}
          chargesNow={cardModal.chargesNow}
          onClose={() => setCardModal(null)}
          onDone={() => {
            setCardModal(null);
            refetchStatus();
            refetch();
          }}
        />
      )}

      {/* Cancel Confirmation Dialog */}
      {showCancelModal && (
        <div role="alertdialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-borderColor space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-redColor">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-headerColor">
                Cancel Subscription?
              </h3>
            </div>
            {isRenewalUnpaid ? (
              <p className="text-sm text-descriptionColor leading-relaxed">
                Your last renewal payment didn&apos;t go through. If you cancel,
                your {activeSubscription?.plan?.name || pausedForPayment?.plan || "Premium"} plan
                ends <span className="font-semibold text-headerColor">now</span> and
                you won&apos;t be charged for it. Your profile and content stay as they are.
              </p>
            ) : (
            <p className="text-sm text-descriptionColor leading-relaxed">
              Are you sure you want to cancel your {activeSubscription?.plan?.name || "Premium"} subscription?
              You will continue to have access to your plan benefits until the end of your current billing period on{" "}
              <span className="font-semibold text-headerColor">
                {activeSubscription?.expiresAt ? dayjs(activeSubscription.expiresAt).format("MMM DD, YYYY") : "the end of the cycle"}
              </span>.
            </p>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="rounded-full border border-borderColor px-4 py-2 text-sm font-semibold text-headerColor hover:bg-bgColor transition-colors cursor-pointer"
              >
                Keep Subscription
              </button>
              <button
                type="button"
                disabled={isCancelingSub}
                onClick={handleCancelSubscription}
                className="rounded-full bg-redColor px-5 py-2 text-sm font-semibold text-white hover:bg-redColor/90 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isCancelingSub ? "Canceling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- Transactions Section ----------------- */}
      <div className="space-y-5">
        {/* Pill Tabs: Subscription & Boosting */}
        <div className="flex justify-end">
          <div className="inline-flex items-center p-1 rounded-xl bg-sectionColor border border-borderColor">
            <button
              type="button"
              onClick={() => handleTabChange("subscription")}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "subscription"
                  ? "bg-primaryColor text-whiteColor shadow-xs"
                  : "text-descriptionColor hover:text-headerColor bg-transparent"
              }`}
            >
              Subscription
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("boosting")}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "boosting"
                  ? "bg-primaryColor text-whiteColor shadow-xs"
                  : "text-descriptionColor hover:text-headerColor bg-transparent"
              }`}
            >
              Boosting
            </button>
          </div>
        </div>

        {/* Dynamic Table Container */}
        <div className="overflow-x-auto border rounded-lg">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-grayColor1">
              <Loader2 className="w-8 h-8 animate-spin text-primaryColor" />
              <p className="text-sm font-medium text-descriptionColor">
                Loading billing history...
              </p>
            </div>
          ) : isError ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm text-redColor font-medium">
                Failed to load billing history.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-1.5 rounded-lg bg-primaryColor text-whiteColor text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Retry
              </button>
            </div>
          ) : (
            <DynamicTable
              columns={columns}
              data={billingList}
              tableMinWidth="100%"
              header={{
                bg: "var(--color-bgLightColor, #F8FAFB)",
                padding: "12px 16px",
                text: "var(--color-headerColor, #475467)",
                fontWeight: "600",
                fontSize: "13px",
              }}
              rowStyle={{
                hover: true,
                hoverbg: "hover:bg-sectionColor",
                border: "border-b border-x-0 last:border-0 border-borderColor",
              }}
              noDataMessage="No billing transactions found."
            />
          )}
        </div>

        {/* ----------------- Reusable Pagination ----------------- */}
        {pagination.total > 0 && (
          <div className="pt-2">
            <Pagination
              page={pagination.current_page || page}
              pageSize={pagination.per_page || pageSize}
              total={pagination.total}
              totalPages={pagination.last_page || 1}
              onPageChange={(newPage) => setPage(newPage)}
              showPageSize={true}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              pageSizeOptions={[10, 20, 30, 50]}
            />
          </div>
        )}
      </div>
    </div>
  );
}

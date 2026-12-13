"use client";

import DataTable, { type Column } from "@/components/reusable/dashboard/AdminTable";
import CustomBadge from "@/components/reusable/dashboard/CustomBadge";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import CustomSelect from "@/components/reusable/dashboard/CustomSelect";
import CustomInput from "@/components/reusable/dashboard/CustomInput";
import CustomTitleDescription from "@/components/reusable/dashboard/CustomTitleDes";
import AdminFilterPopover from "@/components/reusable/dashboard/AdminFilterPopover";
import { DateRangePicker } from "@/components/reusable/dashboard/DateRangePicker";
import Pagination from "@/components/reusable/Pagination";
import {
  useAdminCancelSubscriptionMutation,
  useGetMySubscribersQuery,
  useGetPlansQuery,
  useAdminResumeSubscriptionMutation,
} from "@/feature/slice/admin/subscription/subscriptionApi";
import type {
  PaymentPlatform,
  Plan,
  Subscription,
} from "@/feature/slice/admin/subscription/subscriptionType";
import userIcon from "@/public/images/admin/parterner.png";
import { SearchIcon } from "lucide-react";
import { format as formatDate } from "date-fns";
import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import toast from "react-hot-toast";

/**
 * What the admin sees for a subscription. "Canceling" is active in Stripe but set not to renew;
 * the rest follow the stored status.
 */
type DisplayState =
  | "active"
  | "canceling"
  | "past_due"
  | "incomplete"
  | "trialing"
  | "ended";

type SubscriptionRow = {
  id: number;
  img: string;
  subscriber: string;
  email: string | null;
  plan: string;
  platform: PaymentPlatform;
  billingCycle: string | null;
  periodEnd: string | null;
  endsAt: string | null;
  canceledAt: string | null;
  amount: string;
  daysLeft: number | null;
  status: string;
  state: DisplayState;
  joined: string;
};

/** The confirmation the admin is looking at. */
type PendingAction = {
  row: SubscriptionRow;
  kind: "cancel_at_period_end" | "cancel_now" | "revoke" | "resume" | "switch_off";
};

const ENDED_STATUSES = ["canceled", "cancelled", "expired", "incomplete_expired"];

const STATUS_OPTIONS = [
  { label: "All Status", value: "default" },
  { label: "Active", value: "active" },
  { label: "Canceling", value: "canceling" },
  { label: "Complimentary", value: "complimentary" },
  { label: "Past due", value: "past_due" },
  { label: "Incomplete", value: "incomplete" },
  { label: "Trialing", value: "trialing" },
  { label: "Canceled", value: "canceled" },
  { label: "Expired", value: "expired" },
];

const PLATFORM_LABEL: Record<PaymentPlatform, string> = {
  stripe: "Website · Stripe",
  app_store: "App Store",
  play_store: "Google Play",
  app_store_other: "App store",
  complimentary: "Complimentary · free",
};

const formatTableDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : formatDate(parsed, "dd MMM yyyy");
};

const daysPhrase = (days: number | null, verb: string) => {
  if (days === null) return null;
  if (days <= 0) return `${verb} today`;
  return `${verb} in ${days} day${days === 1 ? "" : "s"}`;
};

const displayState = (subscription: Subscription): DisplayState => {
  const status = subscription.status?.toLowerCase();
  if (ENDED_STATUSES.includes(status)) return "ended";
  if (status === "past_due" || status === "unpaid") return "past_due";
  if (status === "incomplete") return "incomplete";
  if (subscription.cancel_at_period_end) return "canceling";
  if (status === "trialing") return "trialing";
  return "active";
};

const statusBadge = (row: SubscriptionRow) => {
  switch (row.state) {
    case "active":
      return <CustomBadge color="active">Active</CustomBadge>;
    case "trialing":
      return <CustomBadge color="blue">Trialing</CustomBadge>;
    case "canceling":
      return <CustomBadge color="orange">Canceling</CustomBadge>;
    case "past_due":
      return <CustomBadge color="suspended">Past due</CustomBadge>;
    case "incomplete":
      return <CustomBadge color="yellow">Incomplete</CustomBadge>;
    default:
      // Neutral, not red: an ended subscription needs no action.
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4D8] bg-[#F4F4F5] px-3 py-1.5 text-[12px] font-semibold leading-[132%] text-[#71717A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#A5A5AB]" />
          {row.status === "expired" || row.status === "incomplete_expired"
            ? "Expired"
            : "Canceled"}
        </span>
      );
  }
};

/** The renewal column: when it renews, when it ends, or why it will not. */
const renewalCell = (row: SubscriptionRow) => {
  switch (row.state) {
    case "active":
    case "trialing":
      return {
        primary: formatTableDate(row.periodEnd),
        secondary: daysPhrase(row.daysLeft, "Renews"),
        tone: "text-grayColor1",
      };
    case "canceling":
      return {
        primary: formatTableDate(row.endsAt ?? row.periodEnd),
        secondary: daysPhrase(row.daysLeft, "Ends"),
        tone: "text-amber-600",
      };
    case "past_due":
      return {
        primary: "Payment failed",
        secondary: "Stripe is retrying the card",
        tone: "text-red-600",
      };
    case "incomplete":
      return {
        primary: "Awaiting payment",
        secondary: "Bank check not completed",
        tone: "text-amber-600",
      };
    default:
      // When it actually ended; the paid-up date can still lie ahead if it was ended early.
      return {
        primary: formatTableDate(row.endsAt ?? row.canceledAt ?? row.periodEnd),
        secondary: "Ended, will not renew",
        tone: "text-grayColor1",
      };
  }
};

/** Which action a row offers, if any. */
const rowAction = (row: SubscriptionRow): PendingAction["kind"] | null => {
  if (row.state === "ended") return null;
  if (row.platform === "complimentary") return "switch_off";
  if (row.platform !== "stripe") return row.state === "canceling" ? null : "revoke";
  if (row.state === "canceling") return "resume";
  if (row.state === "past_due" || row.state === "incomplete") return "cancel_now";
  return "cancel_at_period_end";
};

const ACTION_LABEL: Record<PendingAction["kind"], string> = {
  cancel_at_period_end: "Cancel",
  cancel_now: "Cancel now",
  revoke: "Revoke access",
  resume: "Undo cancel",
  switch_off: "Switch to Basic",
};

const confirmCopy = (action: PendingAction) => {
  const { row } = action;
  const who = `${row.subscriber}'s ${row.plan} subscription`;
  switch (action.kind) {
    case "cancel_at_period_end":
      return {
        title: "Cancel this subscription?",
        body: `${who} will stay active until ${formatTableDate(row.periodEnd)} and will not renew. They won't be charged again. You can undo this until that date.`,
        confirm: "Cancel at period end",
        danger: true,
      };
    case "cancel_now":
      return {
        title: "Cancel this subscription now?",
        body: `${who} has an unpaid invoice. Canceling ends it immediately and stops Stripe from retrying the card. This can't be undone.`,
        confirm: "Cancel now",
        danger: true,
      };
    case "switch_off":
      return {
        title: "Switch this member back to Basic?",
        body: `${row.subscriber} has ${row.plan} for free, given by an admin. Switching it off removes those features immediately and tells them by email. Nothing was charged, so nothing is refunded.`,
        confirm: "Switch to Basic",
        danger: true,
      };
    case "revoke":
      return {
        title: "Revoke app store access?",
        body: `${who} was bought in the ${PLATFORM_LABEL[row.platform]}. This removes their access immediately. Billing is managed by the store: the member must cancel there to stop being charged.`,
        confirm: "Revoke access",
        danger: true,
      };
    default:
      return {
        title: "Undo the cancellation?",
        body: `${who} will renew on ${formatTableDate(row.periodEnd)} as usual, and the member will be charged then.`,
        confirm: "Keep subscription active",
        danger: false,
      };
  }
};

interface OverViewTableProps {
  /** Controlled status filter, shared with the summary cards. */
  statusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  /** Search to start with, e.g. a member's email from an admin notification link. */
  initialSearch?: string;
}

export default function OverViewTable({
  statusFilter: controlledStatus,
  onStatusFilterChange,
  initialSearch = "",
}: OverViewTableProps) {
  const [page, setPage] = useState(1);
  const [planFilter, setPlanFilter] = useState("");
  const [internalStatus, setInternalStatus] = useState("");
  const statusFilter = controlledStatus ?? internalStatus;
  const [date, setDate] = useState<DateRange | undefined>();
  const [search, setSearch] = useState(initialSearch);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const setStatusFilter = (status: string) => {
    if (onStatusFilterChange) onStatusFilterChange(status);
    else setInternalStatus(status);
    setPage(1);
  };

  const queryParams: Record<string, unknown> = { page, per_page: 10 };
  if (planFilter) queryParams.plan_id = planFilter;
  if (statusFilter) queryParams.status = statusFilter;
  if (date?.from) queryParams.date_from = formatDate(date.from, "yyyy-MM-dd");
  if (date?.to) queryParams.date_to = formatDate(date.to, "yyyy-MM-dd");
  if (search.trim()) queryParams.search = search.trim();

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetMySubscribersQuery({ query: queryParams });
  const { data: plansResponse } = useGetPlansQuery();
  const [cancelSubscription, { isLoading: isCanceling }] =
    useAdminCancelSubscriptionMutation();
  const [resumeSubscription, { isLoading: isResuming }] =
    useAdminResumeSubscriptionMutation();
  const isSubmitting = isCanceling || isResuming;

  const planOptions = [
    { label: "All Plans", value: "default" },
    ...(plansResponse?.data ?? []).map((plan: Plan) => ({
      label: plan.name,
      value: plan.id,
    })),
  ];

  const rows: SubscriptionRow[] = useMemo(
    () =>
      (response?.data ?? []).map((subscription: Subscription) => ({
        id: subscription.id,
        img: subscription.subscriber?.image || userIcon.src,
        subscriber: subscription.subscriber?.name || "Unknown",
        email: subscription.subscriber?.email ?? null,
        plan: subscription.plan?.name || "—",
        platform: subscription.platform ?? "stripe",
        billingCycle:
          subscription.billing_cycle || subscription.plan?.billing_cycle || null,
        periodEnd: subscription.next_billing_date,
        endsAt: subscription.ends_at ?? null,
        canceledAt: subscription.canceled_at ?? null,
        amount: subscription.plan?.amount || "0",
        daysLeft: subscription.days_left,
        status: subscription.status,
        state: displayState(subscription),
        joined: subscription.joined_at,
      })),
    [response?.data],
  );

  const total = response?.pagination?.total ?? rows.length;
  const pageSize = response?.pagination?.per_page ?? 10;
  const totalPages = response?.pagination?.last_page ?? 0;

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    try {
      const request =
        pendingAction.kind === "resume"
          ? resumeSubscription({ id: pendingAction.row.id })
          : cancelSubscription({ id: pendingAction.row.id });
      const result = await request.unwrap();
      toast.success(result.message || "Subscription updated.");
      setPendingAction(null);
    } catch (error) {
      const message =
        typeof error === "object" && error && "data" in error
          ? (error.data as { message?: string })?.message
          : undefined;
      toast.error(message || "Could not update this subscription. Please try again.");
    }
  };

  const columns: Column<SubscriptionRow>[] = [
    {
      header: "No.",
      cell: (row) => (
        <span className="text-gray-500">
          {((response?.pagination?.current_page ?? page) - 1) * pageSize +
            rows.findIndex((item) => item.id === row.id) +
            1}
        </span>
      ),
    },
    {
      header: "Subscriber",
      accessor: "subscriber",
      cell: (row) => (
        <div className="flex max-w-[240px] items-center gap-2.5">
          {/* A plain img so a broken or missing photo can fall back to the placeholder. */}
          <img
            src={row.img}
            alt=""
            onError={(event) => {
              const image = event.currentTarget;
              if (image.src !== userIcon.src) image.src = userIcon.src;
            }}
            className="h-8 w-8 shrink-0 rounded-full border border-gray-200/80 object-cover"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#0A0A0A]">{row.subscriber}</p>
            {row.email && (
              <p className="truncate text-xs text-grayColor1" title={row.email}>
                {row.email}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      header: "Plan",
      accessor: "plan",
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <CustomBadge color="gray" className="whitespace-nowrap font-medium">
            {row.plan}
          </CustomBadge>
          <span className="whitespace-nowrap text-[11px] text-grayColor1">
            {PLATFORM_LABEL[row.platform]}
          </span>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (row) => statusBadge(row),
    },
    {
      header: "Renewal",
      cell: (row) => {
        const { primary, secondary, tone } = renewalCell(row);
        return (
          <div className="flex flex-col whitespace-nowrap">
            <span>{primary}</span>
            {secondary && <span className={`text-xs ${tone}`}>{secondary}</span>}
          </div>
        );
      },
    },
    {
      header: "Amount",
      cell: (row) => (
        <span className="whitespace-nowrap">
          ${row.amount}
          <span className="text-grayColor1">
            {" "}
            / {row.billingCycle === "yearly" ? "year" : row.billingCycle === "monthly" ? "month" : "—"}
          </span>
        </span>
      ),
    },
    {
      header: "Joined",
      cell: (row) => <span className="whitespace-nowrap">{formatTableDate(row.joined)}</span>,
    },
    {
      header: "Action",
      cell: (row) => {
        const kind = rowAction(row);
        if (!kind) {
          return (
            <span
              className="text-grayColor1"
              title={
                row.state === "ended"
                  ? "This subscription has ended"
                  : "App store subscriptions can only be resumed by the member"
              }
            >
              —
            </span>
          );
        }
        const isResume = kind === "resume";
        return (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setPendingAction({ row, kind })}
            className={`whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isResume
                ? "border-[#04A1B7] text-[#04A1B7] hover:bg-cyan-50"
                : "border-red-300 text-red-600 hover:bg-red-50"
            }`}
          >
            {ACTION_LABEL[kind]}
          </button>
        );
      },
    },
  ];

  const copy = pendingAction ? confirmCopy(pendingAction) : null;

  return (
    <div>
      <div className="mb-6">
        <CustomTitleDescription
          title="Overview"
          description={`${total.toLocaleString()} Subscriptions`}
          action={<div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:justify-end lg:w-auto lg:items-center">
          <div className="relative w-full lg:w-[260px] lg:shrink-0">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#808897]" />
            <CustomInput
              aria-label="Search subscriptions"
              className="pl-9"
              placeholder="Search by user name or email..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <AdminFilterPopover
            title="Filter subscriptions"
            activeCount={Number(Boolean(planFilter)) + Number(Boolean(statusFilter)) + Number(Boolean(date?.from))}
            onReset={() => { setPlanFilter(""); setStatusFilter(""); setDate(undefined); setPage(1); }}
          >
            <CustomSelect
              label="Plan"
              value={planFilter || "default"}
              onChange={(value) => { setPlanFilter(value === "default" ? "" : String(value)); setPage(1); }}
              options={planOptions}
              placeholder="All Plans"
            />
            <CustomSelect
              label="Status"
              value={statusFilter || "default"}
              onChange={(value) => setStatusFilter(value === "default" ? "" : String(value))}
              options={STATUS_OPTIONS}
            />
            <DateRangePicker
              label="Joined between"
              date={date}
              setDate={(range) => { setDate(range); setPage(1); }}
              placeholder="Select date range"
            />
          </AdminFilterPopover>
          </div>}
        />
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-grayColor1">
          Loading subscriptions…
        </p>
      ) : isError ? (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>Failed to load subscriptions.</span>
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-borderColor py-12 text-center text-sm text-grayColor1">
          {statusFilter || planFilter || search || date?.from
            ? "No subscriptions match these filters."
            : "No subscriptions yet."}
        </div>
      ) : (
        <div className={isFetching ? "opacity-60 transition-opacity" : ""}>
          <DataTable columns={columns} data={rows} />
          {total > 0 && (
            <Pagination
              page={response?.pagination?.current_page ?? page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      <CustomModal
        title={copy?.title}
        open={Boolean(pendingAction)}
        onOpenChange={(open) => !open && !isSubmitting && setPendingAction(null)}
        size="xsm"
      >
        {copy && (
          <div className="space-y-5 p-3">
            <p className="text-sm leading-6 text-grayColor1">{copy.body}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingAction(null)}
                className="h-9 rounded-md border border-borderColor px-4 text-sm text-grayColor1 disabled:opacity-50"
              >
                Go back
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={confirmPendingAction}
                className={`h-9 rounded-md px-4 text-sm font-medium text-white disabled:opacity-50 ${
                  copy.danger ? "bg-red-500 hover:bg-red-600" : "bg-[#04A1B7] hover:bg-[#04A1B7]/90"
                }`}
              >
                {isSubmitting ? "Working…" : copy.confirm}
              </button>
            </div>
          </div>
        )}
      </CustomModal>
    </div>
  );
}

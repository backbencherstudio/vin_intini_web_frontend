"use client";

import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  useGrantComplimentaryPlanMutation,
  useSwitchOffComplimentaryPlanMutation,
} from "@/feature/slice/admin/subscription/subscriptionApi";
import type { AdminUserDetails } from "@/feature/slice/admin/user-management/userTypes";
import dayjs from "dayjs";
import { Gift } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

type PlanType = "premium" | "industry";

/** How long the plan lasts; "none" runs until an admin switches it off. */
const DURATIONS = [
  { value: "1", label: "1 month" },
  { value: "3", label: "3 months" },
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
  { value: "none", label: "No end date" },
  { value: "custom", label: "Until a date…" },
] as const;

type Duration = (typeof DURATIONS)[number]["value"];

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
  return firstFieldError || data?.message || fallback;
};

/** Who a free-plan dialog acts on. */
export type FreePlanTarget = { id: number | string; full_name: string };

/**
 * Give a Basic member Premium or Industry Pro without payment (a guest professor, a reward).
 * Used from the user page and from the All users action menu.
 */
export function GiveFreePlanDialog({ user, onClose }: { user: FreePlanTarget | null; onClose: () => void }) {
  const [planType, setPlanType] = useState<PlanType>("premium");
  const [duration, setDuration] = useState<Duration>("1");
  const [customDate, setCustomDate] = useState("");
  const [note, setNote] = useState("");
  const [grant, { isLoading: isGranting }] = useGrantComplimentaryPlanMutation();

  const tomorrow = dayjs().add(1, "day").format("YYYY-MM-DD");
  const endsAt =
    duration === "none"
      ? null
      : duration === "custom"
        ? customDate || null
        : dayjs().add(Number(duration), "month").format("YYYY-MM-DD");
  const missingDate = duration === "custom" && !customDate;

  const close = () => {
    setPlanType("premium");
    setDuration("1");
    setCustomDate("");
    setNote("");
    onClose();
  };

  const submit = async () => {
    if (!user || missingDate) return;
    try {
      const result = await grant({
        userId: user.id,
        plan_type: planType,
        ends_at: endsAt,
        note: note.trim() || null,
      }).unwrap();
      toast.success(result.message || "Plan given.");
      close();
    } catch (error) {
      toast.error(errorMessage(error, "Could not give this plan."));
    }
  };

  return (
      <CustomModal
        open={Boolean(user)}
        onOpenChange={(next) => {
          if (!next && !isGranting) close();
        }}
        title="Give a free plan"
        size="sm"
      >
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            <span className="font-semibold text-gray-900">{user?.full_name}</span> gets every feature of the plan without
            paying, and is told by email. Nothing is charged, and you can switch it back to Basic at any time.
          </p>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium text-gray-700">Plan</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "premium", label: "Premium" },
                  { value: "industry", label: "Industry Pro" },
                ] as const
              ).map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${
                    planType === option.value ? "border-[#04A1B7] bg-[#04A1B7]/5 text-gray-900" : "border-gray-200 text-gray-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="complimentary-plan"
                    value={option.value}
                    checked={planType === option.value}
                    onChange={() => setPlanType(option.value)}
                    className="accent-[#04A1B7]"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-gray-700">For how long</span>
            <select
              value={duration}
              onChange={(event) => setDuration(event.target.value as Duration)}
              className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400"
            >
              {DURATIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {duration === "custom" && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-700">Last day of access</span>
              <input
                type="date"
                min={tomorrow}
                value={customDate}
                onChange={(event) => setCustomDate(event.target.value)}
                className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400"
              />
            </label>
          )}

          <p className="text-xs text-gray-500">
            {endsAt
              ? `Access ends on ${dayjs(endsAt).format("MMM D, YYYY")}; the member is told by email and goes back to Basic.`
              : "Access stays on until you switch it back to Basic."}
          </p>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-gray-700">Internal note (optional)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. Guest professor, invited by Vanni"
              className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isGranting}
              onClick={close}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isGranting || missingDate}
              onClick={submit}
              className="rounded-lg bg-[#04A1B7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#038a9c] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isGranting ? "Saving…" : "Give plan"}
            </button>
          </div>
        </div>
      </CustomModal>
  );
}

/** Who a switch-off dialog acts on: their live complimentary subscription. */
export type SwitchOffTarget = { userId: number | string; subscriptionId: number | string; full_name: string; plan_name?: string | null };

/** End a complimentary plan now; the member goes back to Basic and is told by email. */
export function SwitchToBasicDialog({ target, onClose }: { target: SwitchOffTarget | null; onClose: () => void }) {
  const [switchOff, { isLoading: isSwitchingOff }] = useSwitchOffComplimentaryPlanMutation();

  const turnOff = async () => {
    if (!target) return;
    try {
      const result = await switchOff({ subscriptionId: target.subscriptionId, userId: target.userId }).unwrap();
      toast.success(result.message || "Complimentary plan switched off.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not switch this plan off."));
    }
  };

  return (
      <CustomModal
        open={Boolean(target)}
        onOpenChange={(next) => {
          if (!next && !isSwitchingOff) onClose();
        }}
        title="Switch back to Basic?"
        size="sm"
      >
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            <span className="font-semibold text-gray-900">{target?.full_name}</span> loses the{" "}
            {target?.plan_name?.replace(/\s+(monthly|yearly)$/i, "") || "complimentary"} features straight away and is told by email. Their profile and
            content stay as they are.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isSwitchingOff}
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
            >
              Keep the plan
            </button>
            <button
              type="button"
              disabled={isSwitchingOff}
              onClick={turnOff}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              {isSwitchingOff ? "Saving…" : "Switch to Basic"}
            </button>
          </div>
        </div>
      </CustomModal>
  );
}

/**
 * The free-plan controls on the user page: give a plan to a Basic member, or switch a
 * complimentary plan off again. Paying members are left alone: their plan is billed.
 */
export default function ComplimentaryPlanControl({ user }: { user: AdminUserDetails }) {
  const subscription = user.subscription;
  const isComplimentary = Boolean(subscription?.is_subscribed && subscription?.is_complimentary);
  const isPaying = Boolean(subscription?.is_subscribed && !subscription?.is_complimentary);

  const [open, setOpen] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  if (isPaying || user.is_suspended) return null;

  return (
    <div className="pt-3">
      {isComplimentary ? (
        <div className="space-y-2">
          {subscription?.grant_note && (
            <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
              <span className="font-medium text-gray-700">Note: </span>
              {subscription.grant_note}
            </p>
          )}
          <button
            type="button"
            onClick={() => setConfirmOff(true)}
            className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
          >
            Switch back to Basic
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#04A1B7]/40 px-3 py-2 text-sm font-semibold text-[#04A1B7] hover:bg-[#04A1B7]/5 cursor-pointer"
        >
          <Gift className="h-4 w-4" />
          Give a free plan
        </button>
      )}

      <GiveFreePlanDialog user={open ? user : null} onClose={() => setOpen(false)} />
      <SwitchToBasicDialog
        target={
          confirmOff && subscription?.id
            ? { userId: user.id, subscriptionId: subscription.id, full_name: user.full_name, plan_name: subscription.plan_name }
            : null
        }
        onClose={() => setConfirmOff(false)}
      />
    </div>
  );
}

"use client";

import CustomModal from "@/components/reusable/dashboard/CustomModal";
import { useRemoveIncompleteSignupMutation } from "@/feature/slice/admin/user-management";
import { useState } from "react";
import toast from "react-hot-toast";
import { MIN_SUSPENSION_REASON_LENGTH } from "./SuspendUserDialog";

export interface RemoveSignupTarget {
  id: number;
  email: string;
}

/**
 * Remove a sign-up that never finished onboarding (abandoned or fake). It cannot
 * be undone, so it needs a reason; the address becomes free to sign up again.
 */
export default function RemoveSignupDialog({
  target,
  onClose,
}: {
  target: RemoveSignupTarget | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [lastId, setLastId] = useState<number | null>(null);
  const [removeSignup, { isLoading }] = useRemoveIncompleteSignupMutation();

  const currentId = target?.id ?? null;
  if (currentId !== lastId) {
    setLastId(currentId);
    setReason("");
  }

  const trimmed = reason.trim();
  const tooShort = trimmed.length < MIN_SUSPENSION_REASON_LENGTH;

  const submit = async () => {
    if (!target || tooShort) return;
    try {
      const result = await removeSignup({ userId: target.id, reason: trimmed }).unwrap();
      toast.success(result.message);
      onClose();
    } catch (error) {
      const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
      toast.error(data?.errors?.reason?.[0] || data?.message || "Could not remove this sign-up.");
    }
  };

  return (
    <CustomModal
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
      title="Remove sign-up"
      size="sm"
    >
      {target && (
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            The unfinished account for <span className="font-semibold text-gray-900">{target.email}</span> is removed
            for good. The person can sign up again later with the same address. This cannot be undone.
          </p>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-gray-700">Reason (kept in the audit log)</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Fake sign-up, disposable email address"
              className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
            {tooShort && <span className="block text-xs text-gray-500">At least {MIN_SUSPENSION_REASON_LENGTH} characters.</span>}
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading || tooShort}
              onClick={submit}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? "Removing…" : "Remove sign-up"}
            </button>
          </div>
        </div>
      )}
    </CustomModal>
  );
}

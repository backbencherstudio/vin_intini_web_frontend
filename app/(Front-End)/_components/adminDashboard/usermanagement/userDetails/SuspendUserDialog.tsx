"use client";

import CustomModal from "@/components/reusable/dashboard/CustomModal";
import { useToggleUserSuspendMutation } from "@/feature/slice/admin/user-management";
import { useState } from "react";
import toast from "react-hot-toast";

/** Matches the backend: the member is shown the reason, so it must say something. */
export const MIN_SUSPENSION_REASON_LENGTH = 5;

export interface SuspendTarget {
  id: number;
  full_name: string;
  is_suspended: boolean;
}

/**
 * Confirm a suspension (with a required reason) or a reactivation.
 * Suspending signs the member out everywhere, so it is never one click.
 */
export default function SuspendUserDialog({
  user,
  onClose,
}: {
  user: SuspendTarget | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [lastUserId, setLastUserId] = useState<number | null>(null);
  const [toggleSuspend, { isLoading }] = useToggleUserSuspendMutation();

  // Start every dialog with an empty reason.
  const currentId = user?.id ?? null;
  if (currentId !== lastUserId) {
    setLastUserId(currentId);
    setReason("");
  }

  const suspending = user ? !user.is_suspended : false;
  const trimmed = reason.trim();
  const tooShort = suspending && trimmed.length < MIN_SUSPENSION_REASON_LENGTH;

  const submit = async () => {
    if (!user || tooShort) return;
    try {
      const result = await toggleSuspend({
        userId: user.id,
        is_suspended: suspending,
        reason: suspending ? trimmed : undefined,
      }).unwrap();
      toast.success(result.message);
      onClose();
    } catch (error) {
      const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
      toast.error(data?.errors?.reason?.[0] || data?.message || "Could not update this account.");
    }
  };

  return (
    <CustomModal
      open={Boolean(user)}
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
      title={suspending ? "Suspend account" : "Reactivate account"}
      size="sm"
    >
      {user && (
        <div className="space-y-4 pt-1 text-sm">
          <p className="text-gray-600">
            {suspending ? (
              <>
                <span className="font-semibold text-gray-900">{user.full_name}</span> is signed out of every device and
                cannot sign in until the account is reactivated. They are emailed the reason below.
              </>
            ) : (
              <>
                <span className="font-semibold text-gray-900">{user.full_name}</span> can sign in again straight away and
                is told by email.
              </>
            )}
          </p>

          {suspending && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-700">Reason shown to the member</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Repeated spam in groups after a warning"
                className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
              <span className="block text-xs text-gray-500">
                {tooShort
                  ? `At least ${MIN_SUSPENSION_REASON_LENGTH} characters.`
                  : `${trimmed.length}/1000`}
              </span>
            </label>
          )}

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
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
                suspending ? "bg-red-600 hover:bg-red-700" : "bg-gray-900 hover:bg-gray-800"
              }`}
            >
              {isLoading ? "Saving…" : suspending ? "Suspend account" : "Reactivate account"}
            </button>
          </div>
        </div>
      )}
    </CustomModal>
  );
}

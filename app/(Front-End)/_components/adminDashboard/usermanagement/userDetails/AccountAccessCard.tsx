"use client";

import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  useCancelEmailChangeMutation,
  useRequestEmailChangeMutation,
  useSendPasswordResetLinkMutation,
  useSignOutEverywhereMutation,
} from "@/feature/slice/admin/user-management/userApi";
import type { AdminUserDetails } from "@/feature/slice/admin/user-management/userTypes";
import dayjs from "dayjs";
import { ChevronRight, Clock, KeyRound, LifeBuoy, LogOut, Mail } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Card } from "./UserDetailsUi";

/** Matches UserAccountAccessController on the server. */
const RESET_LINK_MINUTES = 60;
const EMAIL_CHANGE_HOURS = 48;
const MIN_REASON_LENGTH = 5;

type Dialog = "reset" | "signout" | "email" | null;

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
  return firstFieldError || data?.message || fallback;
};

/**
 * Support tools for a member who is locked out. The admin never sees or sets a
 * password and never changes an email outright: the member finishes each change
 * from their own inbox, and every action is written to the security audit log.
 */
export default function AccountAccessCard({ user }: { user: AdminUserDetails }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [cancelEmailChange, { isLoading: isCancelling }] = useCancelEmailChangeMutation();

  if (user.is_admin || user.is_deleted || user.is_purged) return null;

  const hasPassword = user.has_password ?? user.security?.has_password ?? true;
  const pending = user.pending_email_change;
  const sessions = user.active_sessions ?? 0;

  const cancelPending = async () => {
    try {
      const result = await cancelEmailChange(Number(user.id)).unwrap();
      toast.success(result.message || "Email change cancelled.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not cancel the email change."));
    }
  };

  const actions = [
    {
      key: "reset" as const,
      icon: KeyRound,
      label: hasPassword ? "Send password reset link" : "Send set-password link",
      hint: user.is_suspended ? "Restore the account first" : "The member chooses the new password",
      disabled: Boolean(user.is_suspended),
    },
    {
      key: "signout" as const,
      icon: LogOut,
      label: "Sign out of all devices",
      hint: sessions > 0 ? `${sessions.toLocaleString()} active ${sessions === 1 ? "session" : "sessions"}` : "No active sessions",
      disabled: false,
    },
    {
      key: "email" as const,
      icon: Mail,
      label: pending ? "Send a new email change" : "Change email address",
      hint: "The new address must confirm",
      disabled: false,
    },
  ];

  return (
    <Card title="Account access" icon={<LifeBuoy className="h-4 w-4 text-gray-400" />}>
      {pending && (
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-amber-900">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Email change waiting
          </p>
          <p className="mt-1 text-amber-800 [overflow-wrap:anywhere]">
            Moves to <span className="font-medium">{pending.new_email}</span> once confirmed. Link expires{" "}
            {dayjs(pending.expires_at).format("MMM D, h:mm A")}.
          </p>
          <button
            type="button"
            onClick={cancelPending}
            disabled={isCancelling}
            className="mt-2 font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950 disabled:opacity-60 cursor-pointer"
          >
            {isCancelling ? "Cancelling…" : "Cancel change"}
          </button>
        </div>
      )}

      <ul className="-mx-1 space-y-0.5">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <li key={action.key}>
              <button
                type="button"
                disabled={action.disabled}
                onClick={() => setDialog(action.key)}
                className="group flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF8F6] text-[#04A1B7]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-gray-900">{action.label}</span>
                  <span className="block truncate text-xs text-gray-500">{action.hint}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-500" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] leading-4 text-gray-400">
        You never see or choose a password. Every action is logged.
      </p>

      <ResetLinkDialog user={user} hasPassword={hasPassword} open={dialog === "reset"} onClose={() => setDialog(null)} />
      <SignOutDialog user={user} sessions={sessions} open={dialog === "signout"} onClose={() => setDialog(null)} />
      <EmailChangeDialog user={user} open={dialog === "email"} onClose={() => setDialog(null)} />
    </Card>
  );
}

type DialogProps = { user: AdminUserDetails; open: boolean; onClose: () => void };

function DialogButtons({
  busy,
  disabled,
  label,
  busyLabel,
  onCancel,
  onConfirm,
  danger = false,
}: {
  busy: boolean;
  disabled?: boolean;
  label: string;
  busyLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  danger?: boolean;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="button"
        disabled={busy || disabled}
        onClick={onConfirm}
        className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
          danger ? "bg-red-600 hover:bg-red-700" : "bg-[#04A1B7] hover:bg-[#038a9c]"
        }`}
      >
        {busy ? busyLabel : label}
      </button>
    </div>
  );
}

function ResetLinkDialog({ user, hasPassword, open, onClose }: DialogProps & { hasPassword: boolean }) {
  const [signOut, setSignOut] = useState(false);
  const [send, { isLoading }] = useSendPasswordResetLinkMutation();

  const close = () => {
    setSignOut(false);
    onClose();
  };

  const submit = async () => {
    try {
      const result = await send({ userId: Number(user.id), signOutEverywhere: signOut }).unwrap();
      toast.success(result.message || "Reset link sent.");
      close();
    } catch (error) {
      toast.error(errorMessage(error, "Could not send the reset link."));
    }
  };

  return (
    <CustomModal
      open={open}
      onOpenChange={(next) => {
        if (!next && !isLoading) close();
      }}
      title={hasPassword ? "Send password reset link" : "Send set-password link"}
      size="sm"
    >
      <div className="space-y-4 pt-1 text-sm">
        <p className="text-gray-600">
          We email <span className="font-semibold text-gray-900 [overflow-wrap:anywhere]">{user.email}</span> a one-time
          link that works for {RESET_LINK_MINUTES} minutes. The member chooses the new password; you never see it.
          {!hasPassword && " This account signs in with Google, so the link adds a password alongside it."}
        </p>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 p-3">
          <input
            type="checkbox"
            checked={signOut}
            onChange={(event) => setSignOut(event.target.checked)}
            className="mt-0.5 accent-[#04A1B7]"
          />
          <span>
            <span className="block font-medium text-gray-900">Also sign out of all devices now</span>
            <span className="block text-xs text-gray-500">
              Use this if someone else may be in the account. Setting the new password signs out every device anyway.
            </span>
          </span>
        </label>
        <DialogButtons busy={isLoading} label="Send link" busyLabel="Sending…" onCancel={close} onConfirm={submit} />
      </div>
    </CustomModal>
  );
}

function SignOutDialog({ user, sessions, open, onClose }: DialogProps & { sessions: number }) {
  const [signOut, { isLoading }] = useSignOutEverywhereMutation();

  const submit = async () => {
    try {
      const result = await signOut(Number(user.id)).unwrap();
      toast.success(result.message || "Signed out of all devices.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign this member out."));
    }
  };

  return (
    <CustomModal
      open={open}
      onOpenChange={(next) => {
        if (!next && !isLoading) onClose();
      }}
      title="Sign out of all devices"
      size="sm"
    >
      <div className="space-y-4 pt-1 text-sm">
        <p className="text-gray-600">
          <span className="font-semibold text-gray-900">{user.full_name}</span> is signed out on every phone and browser
          {sessions > 0 ? ` (${sessions.toLocaleString()} active ${sessions === 1 ? "session" : "sessions"})` : ""} and
          has to sign in again. Their password does not change.
        </p>
        <DialogButtons
          busy={isLoading}
          label="Sign out everywhere"
          busyLabel="Signing out…"
          onCancel={onClose}
          onConfirm={submit}
          danger
        />
      </div>
    </CustomModal>
  );
}

function EmailChangeDialog({ user, open, onClose }: DialogProps) {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [request, { isLoading }] = useRequestEmailChangeMutation();

  const trimmedEmail = email.trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const sameAsNow = trimmedEmail.toLowerCase() === String(user.email ?? "").toLowerCase();
  const validReason = reason.trim().length >= MIN_REASON_LENGTH;

  const close = () => {
    setEmail("");
    setReason("");
    onClose();
  };

  const submit = async () => {
    if (!validEmail || sameAsNow || !validReason) return;
    try {
      const result = await request({ userId: Number(user.id), email: trimmedEmail, reason: reason.trim() }).unwrap();
      toast.success(result.message || "Confirmation link sent.");
      close();
    } catch (error) {
      toast.error(errorMessage(error, "Could not start the email change."));
    }
  };

  return (
    <CustomModal
      open={open}
      onOpenChange={(next) => {
        if (!next && !isLoading) close();
      }}
      title="Change email address"
      size="sm"
    >
      <form
        className="space-y-4 pt-1 text-sm"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="text-gray-600">
          The new address gets a confirmation link that works for {EMAIL_CHANGE_HOURS} hours. The email changes only
          when it is confirmed. The current address,{" "}
          <span className="font-medium text-gray-900 [overflow-wrap:anywhere]">{user.email}</span>, is told right away.
        </p>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-gray-700">New email</span>
          <input
            type="email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400"
          />
          {trimmedEmail !== "" && sameAsNow && <span className="block text-xs text-red-600">This is already the account email.</span>}
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-gray-700">Reason (kept in the audit log)</span>
          <textarea
            rows={2}
            maxLength={1000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Member lost access to their work inbox; identity checked by video call"
            className="w-full rounded-lg border border-gray-200 p-2.5 text-sm text-gray-800 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
          />
        </label>

        <p className="text-xs text-gray-500">
          Check the member&apos;s identity before you send this. Once confirmed they sign in with the new address and are
          signed out of every device.
        </p>

        <DialogButtons
          busy={isLoading}
          disabled={!validEmail || sameAsNow || !validReason}
          label="Send confirmation link"
          busyLabel="Sending…"
          onCancel={close}
          onConfirm={submit}
        />
      </form>
    </CustomModal>
  );
}

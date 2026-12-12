"use client";

import { useConfirmEmailChangeMutation } from "@/feature/slice/auth/authSlice";
import { CheckCircle2, Loader2, MailX } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Opened from the link support emails to a member's new address. Confirming
 * moves the account to that address and signs the member out everywhere.
 */
export default function ConfirmEmailChangePage() {
  const [confirmEmailChange, { isUninitialized, isLoading, isSuccess, data, error }] =
    useConfirmEmailChangeMutation();
  const started = useRef(false);
  const [missingToken, setMissingToken] = useState(false);

  useEffect(() => {
    // The link works once, so never send it twice (React dev mode runs effects twice).
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    // Keep the one-time token out of browser history and referrers.
    window.history.replaceState(null, "", window.location.pathname);
    if (token) confirmEmailChange(token);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable after mount
    else setMissingToken(true);
  }, [confirmEmailChange]);

  const noToken = missingToken && isUninitialized;
  const errorMessage =
    (error as { data?: { message?: string } } | undefined)?.data?.message ??
    (noToken
      ? "This link is incomplete. Open it again from the email, or ask Mind Unite support for a new one."
      : "We could not confirm your new email. Please try again in a moment.");

  return (
    <div className="flex flex-col items-center py-6 text-center">
      {isSuccess ? (
        <>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EDF8F6] text-[#04A1B7]">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-headerColor md:text-xl lg:text-2xl">
            Email confirmed
          </h1>
          <p className="mt-2 max-w-sm text-sm text-descriptionColor">
            Your account now uses{" "}
            <span className="font-medium text-headerColor">{data?.data?.email}</span>.
            You were signed out of every device; sign in with your new email to continue.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#04A1B7] px-6 text-sm font-semibold text-white transition hover:bg-[#038A9D]"
          >
            Sign in
          </Link>
        </>
      ) : error || noToken ? (
        <>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <MailX className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-headerColor md:text-xl lg:text-2xl">
            Link not valid
          </h1>
          <p className="mt-2 max-w-sm text-sm text-descriptionColor">{errorMessage}</p>
          <Link
            href="/login"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg border border-gray-200 px-6 text-sm font-semibold text-headerColor transition hover:bg-gray-50"
          >
            Go to sign in
          </Link>
        </>
      ) : (
        <div role="status" className="flex flex-col items-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#04A1B7]" aria-hidden="true" />
          <p className="mt-3 text-sm text-descriptionColor">
            {isLoading ? "Confirming your new email…" : "Opening your link…"}
          </p>
        </div>
      )}
    </div>
  );
}

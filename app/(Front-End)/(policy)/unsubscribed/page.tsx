import { MailX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Unsubscribed - Mind Unite",
  robots: { index: false },
};

/**
 * Where an alert email's unsubscribe link lands after the API has turned that email off.
 * Works signed in or not: the link itself identified the member.
 */
export default async function UnsubscribedPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  const label = topic?.trim().slice(0, 100) || "these emails";

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-borderColor bg-white p-8 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primaryColor/10 text-primaryColor">
          <MailX className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-headerColor">
          You are unsubscribed
        </h1>
        <p className="mt-2 text-sm text-descriptionColor">
          You turned off{" "}
          <span className="font-semibold text-headerColor">{label}</span>.
          Other emails, such as security alerts, are not affected.
        </p>
        <p className="mt-4 text-sm text-descriptionColor">
          Changed your mind? You can turn it back on at any time.
        </p>
        <Link
          href="/mu/settings/notifications"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-primaryColor px-5 text-sm font-medium text-white transition-colors hover:bg-primaryColor/90"
        >
          Notification settings
        </Link>
      </div>
    </div>
  );
}

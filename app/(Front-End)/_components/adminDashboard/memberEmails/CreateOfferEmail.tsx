"use client";

import { Button } from "@/components/ui/button";
import { useGetMemberEmailQuery } from "@/feature/slice/admin/settings/memberEmailApi";
import Link from "next/link";
import OfferEmailComposer from "./OfferEmailComposer";

/**
 * The create page. With ?from=<id> ("Use as a new draft") it starts from that sent
 * email's content.
 */
export default function CreateOfferEmail({ fromId }: { fromId?: number }) {
  const { data, isError } = useGetMemberEmailQuery(fromId ?? 0, {
    skip: !fromId,
  });

  if (!fromId) return <OfferEmailComposer />;

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white py-16 text-sm text-gray-500">
        That email could not be loaded.
        <Button asChild variant="outline">
          <Link href="/dashboard/member-emails/create">
            Start a blank email
          </Link>
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-lg bg-gray-100" />
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="h-[560px] animate-pulse rounded-xl bg-gray-100" />
          <div className="h-[560px] animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    );
  }

  const email = data.data;
  return (
    <OfferEmailComposer
      key={email.id}
      initial={{
        subject: email.subject,
        heading: email.heading,
        message: email.message,
        button_label: email.button_label ?? "",
        button_url: email.button_url ?? "",
      }}
    />
  );
}

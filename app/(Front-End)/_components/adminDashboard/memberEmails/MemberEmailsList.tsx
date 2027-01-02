"use client";

import CustomTitleDescription from "@/components/reusable/dashboard/CustomTitleDes";
import { Button } from "@/components/ui/button";
import { useGetOfferAudienceQuery } from "@/feature/slice/admin/settings/memberEmailApi";
import { Gauge, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SentEmailsHistory from "./SentEmailsHistory";

/**
 * Admin: every offer email sent to members, with a button to write a new one.
 */
export default function MemberEmailsList() {
  const router = useRouter();
  const { data: audience } = useGetOfferAudienceQuery();
  const stats = audience?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <CustomTitleDescription
          title="Member Emails"
          description="Email members about membership news and offers."
        />
        <Button
          asChild
          className="bg-primaryColor text-white hover:bg-primaryColor/90"
        >
          <Link href="/dashboard/member-emails/create">
            <Plus className="h-4 w-4" />
            Create new offer
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primaryColor/10 text-primaryColor">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold tabular-nums text-headerColor">
              {stats ? stats.recipients.toLocaleString() : "—"}
            </p>
            <p className="text-xs text-gray-500">
              members agreed to offer emails
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Gauge className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold tabular-nums text-headerColor">
              {stats
                ? `${stats.remaining_today.toLocaleString()} / ${stats.daily_limit.toLocaleString()}`
                : "—"}
            </p>
            <p className="text-xs text-gray-500">
              bulk emails left today (the limit keeps sign-in emails working)
            </p>
          </div>
        </div>
      </div>

      <SentEmailsHistory
        onReuse={(email) =>
          router.push(`/dashboard/member-emails/create?from=${email.id}`)
        }
      />
    </div>
  );
}

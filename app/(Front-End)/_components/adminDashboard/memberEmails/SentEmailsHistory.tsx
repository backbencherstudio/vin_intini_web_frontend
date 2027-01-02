"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetMemberEmailQuery,
  useGetMemberEmailRecipientsQuery,
  useGetMemberEmailsQuery,
  type MemberEmailDetail,
  type MemberEmailSummary,
  type Pagination,
} from "@/feature/slice/admin/settings/memberEmailApi";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Mail,
  Search,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import EmailFrame from "./EmailFrame";

const formatDate = (iso: string | null) =>
  iso ? format(new Date(iso), "MMM d, yyyy, h:mm a") : "—";

function StatusBadge({ email }: { email: MemberEmailSummary }) {
  const styles = {
    sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    sending: "bg-amber-50 text-amber-700 ring-amber-200",
    failed: "bg-red-50 text-red-700 ring-red-200",
  } as const;
  const labels = { sent: "Sent", sending: "Sending", failed: "Failed" };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        styles[email.status],
      )}
    >
      {labels[email.status]}
    </span>
  );
}

/** "120 of 300", plus when a send held back by the daily limit continues. */
function Progress({ email }: { email: MemberEmailSummary }) {
  return (
    <div>
      <p className="tabular-nums text-headerColor">
        {email.status === "sent"
          ? email.sent_count.toLocaleString()
          : `${email.sent_count.toLocaleString()} of ${email.recipient_count.toLocaleString()}`}
      </p>
      {email.status === "sending" && email.next_batch_at && (
        <p className="text-xs text-gray-500">
          Rest on {formatDate(email.next_batch_at)} (daily limit)
        </p>
      )}
    </div>
  );
}

function Pager({
  pagination,
  onPage,
  noun,
}: {
  pagination: Pagination;
  onPage: (page: number) => void;
  noun: string;
}) {
  if (pagination.total === 0) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
      <span>
        Showing {pagination.from}–{pagination.to} of {pagination.total} {noun}
      </span>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label="Previous page"
          disabled={pagination.current_page <= 1}
          onClick={() => onPage(pagination.current_page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label="Next page"
          disabled={pagination.current_page >= pagination.last_page}
          onClick={() => onPage(pagination.current_page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Recipients({ emailId }: { emailId: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isFetching, isError } = useGetMemberEmailRecipientsQuery({
    id: emailId,
    page,
    search: search.trim(),
  });

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <div className="border-b border-gray-100 p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name or email"
            className="h-9 w-full rounded-md border border-gray-300 pl-9 pr-3 text-sm focus:border-primaryColor focus:outline-none"
          />
        </div>
      </div>
      <div
        className={cn("divide-y divide-gray-100", isFetching && "opacity-60")}
      >
        {isError ? (
          <p className="p-4 text-sm text-gray-500">
            The recipients could not be loaded.
          </p>
        ) : !data ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-12 animate-pulse bg-gray-50" />
          ))
        ) : data.data.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">
            {search.trim()
              ? "No member matches this search."
              : "Nobody has received it yet."}
          </p>
        ) : (
          data.data.map((recipient) => (
            <div
              key={recipient.user_id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-headerColor">
                  {recipient.name || "Deleted member"}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {recipient.email}
                </p>
              </div>
              <span className="shrink-0 text-xs text-gray-500">
                {formatDate(recipient.sent_at)}
              </span>
            </div>
          ))
        )}
      </div>
      {data && (
        <Pager pagination={data.pagination} onPage={setPage} noun="members" />
      )}
    </div>
  );
}

function SentEmailDialog({
  emailId,
  onClose,
  onReuse,
}: {
  emailId: number;
  onClose: () => void;
  onReuse: (email: MemberEmailDetail) => void;
}) {
  const { data, isError } = useGetMemberEmailQuery(emailId);
  const email = data?.data;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="pr-6">
            {email?.subject ?? "Sent email"}
          </DialogTitle>
          <DialogDescription>
            {email
              ? `Sent by ${email.sent_by ?? "a former admin"} on ${formatDate(email.created_at)}`
              : "Loading…"}
          </DialogDescription>
        </DialogHeader>

        {isError ? (
          <p className="py-10 text-center text-sm text-gray-500">
            This email could not be loaded.
          </p>
        ) : !email ? (
          <div className="h-96 animate-pulse rounded-lg bg-gray-50" />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="rounded-lg bg-[#f4f7fa] p-3">
              <EmailFrame html={email.html} />
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-gray-200 p-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <div className="mt-1">
                    <StatusBadge email={email} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Members reached</p>
                  <div className="mt-1">
                    <Progress email={email} />
                  </div>
                </div>
                {email.finished_at && (
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Finished</p>
                    <p className="mt-1 text-headerColor">
                      {formatDate(email.finished_at)}
                    </p>
                  </div>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => onReuse(email)}
              >
                <Copy className="h-4 w-4" />
                Use as a new draft
              </Button>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-headerColor">
                  Recipients
                </h4>
                <Recipients emailId={email.id} />
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Every email admins sent to members: what, when, by whom, to how many, and who received
 * it. Test sends to the admin are not listed.
 */
export default function SentEmailsHistory({
  onReuse,
}: {
  onReuse: (email: MemberEmailDetail) => void;
}) {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError, isFetching, refetch } =
    useGetMemberEmailsQuery({ page });

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-5 py-4">
        <h3 className="text-base font-semibold text-headerColor">
          Sent emails
        </h3>
        <p className="text-sm text-gray-500">
          Every email sent to members, with who received it.
        </p>
      </div>

      {isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-sm text-gray-500">
          The sent emails could not be loaded.
          <Button type="button" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : isLoading || !data ? (
        <div className="divide-y divide-gray-100">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse bg-gray-50/60" />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <Mail className="h-5 w-5" />
          </span>
          <p className="text-sm font-medium text-headerColor">
            No emails sent yet
          </p>
          <p className="text-sm text-gray-500">
            Emails you send to members will be listed here.
          </p>
          <Button
            asChild
            className="mt-2 bg-primaryColor text-white hover:bg-primaryColor/90"
          >
            <Link href="/dashboard/member-emails/create">
              <Plus className="h-4 w-4" />
              Create new offer
            </Link>
          </Button>
        </div>
      ) : (
        <div className={cn("overflow-x-auto", isFetching && "opacity-60")}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">Subject</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Members reached</th>
                <th className="px-5 py-3 font-medium">Sent by</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.data.map((email) => (
                <tr key={email.id} className="hover:bg-gray-50/60">
                  <td className="max-w-xs px-5 py-3">
                    <p className="truncate font-medium text-headerColor">
                      {email.subject}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge email={email} />
                  </td>
                  <td className="px-5 py-3">
                    <Progress email={email} />
                  </td>
                  <td className="px-5 py-3 text-gray-600">
                    {email.sent_by ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                    {formatDate(email.created_at)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setOpenId(email.id)}
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <Pager pagination={data.pagination} onPage={setPage} noun="emails" />
      )}

      {openId !== null && (
        <SentEmailDialog
          emailId={openId}
          onClose={() => setOpenId(null)}
          onReuse={(email) => {
            setOpenId(null);
            onReuse(email);
          }}
        />
      )}
    </section>
  );
}

"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import {
  type AdminAppeal,
  type AppealStatusFilter,
  useDecideAdminAppealMutation,
  useGetAdminAppealsQuery,
} from "@/feature/slice/admin/reports/adminReportApi";
import { ChevronLeft, ChevronRight, EyeOff, Scale } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { ParticipantCell } from "./ReportUi";

/** Matches the backend: a rejection must tell the member why, in at least this many characters. */
const MIN_REJECT_REASON_LENGTH = 5;

const STATUS_META: Record<AdminAppeal["status"], { label: string; dot: string }> = {
  pending: { label: "Waiting for decision", dot: "bg-amber-500" },
  approved: { label: "Approved · post restored", dot: "bg-emerald-500" },
  rejected: { label: "Rejected · post stays hidden", dot: "bg-gray-400" },
};

/**
 * Members' requests to re-review a hidden post. Approving restores the post;
 * either way the member is notified with the moderator's response.
 */
export default function AppealsQueue() {
  const [status, setStatus] = useState<AppealStatusFilter>("pending");
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminAppealsQuery({ status, page, per_page: 10 });
  const appeals = data?.data ?? [];
  const pagination = data?.pagination;
  // Deciding the last appeal on the last page shrinks the list: step back to a page that exists.
  if (pagination && !isFetching && page > Math.max(1, pagination.last_page)) {
    setPage(Math.max(1, pagination.last_page));
  }
  const summary = data?.summary;

  const tabs: { id: AppealStatusFilter; label: string; count?: number; hint: string }[] = [
    { id: "pending", label: "Waiting", count: summary?.pending, hint: "Appeals that need a decision, oldest first." },
    { id: "approved", label: "Approved", count: summary?.approved, hint: "The post was restored and the member was told." },
    { id: "rejected", label: "Rejected", count: summary?.rejected, hint: "The post stayed hidden; the member got your reason." },
    {
      id: "all",
      label: "All",
      count: summary ? summary.pending + summary.approved + summary.rejected : undefined,
      hint: "Every appeal and the response that was sent.",
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div role="tablist" aria-label="Appeal status" className="flex items-center gap-1 overflow-x-auto border-b border-gray-200 px-3">
        {tabs.map((tab) => {
          const active = status === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatus(tab.id);
                setPage(1);
              }}
              className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm transition cursor-pointer ${
                active ? "border-[#04A1B7] font-semibold text-gray-900" : "border-transparent font-medium text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={`text-xs tabular-nums ${active ? "text-gray-700" : "text-gray-400"}`}>{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <p className="px-4 pt-3 text-xs text-gray-500">
        {tabs.find((tab) => tab.id === status)?.hint} Members can appeal a hidden post once.
      </p>

      <div className="p-3 sm:p-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : isError ? (
          <p role="alert" className="py-10 text-center text-sm text-gray-600">
            Could not load appeals.{" "}
            <button type="button" onClick={() => refetch()} className="font-semibold text-[#04A1B7] hover:underline cursor-pointer">
              Try again
            </button>
          </p>
        ) : appeals.length === 0 ? (
          <div className="py-12 text-center">
            <Scale className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-2 text-sm font-medium text-gray-700">{status === "pending" ? "No appeals waiting" : "No appeals here"}</p>
            <p className="mt-0.5 text-xs text-gray-500">
              When you hide a post, its author can ask for a review from their Hidden posts page. Those requests land here.
            </p>
          </div>
        ) : (
          <ul className={`space-y-3 ${isFetching ? "opacity-60" : ""}`}>
            {appeals.map((appeal) => (
              <AppealCard key={appeal.id} appeal={appeal} />
            ))}
          </ul>
        )}

        {pagination && pagination.last_page > 1 && (
          <div className="mt-3 flex items-center justify-end gap-2 text-xs text-gray-500">
            <span>
              Page {pagination.current_page} of {pagination.last_page}
            </span>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2 py-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2 py-1 disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AppealCard({ appeal }: { appeal: AdminAppeal }) {
  const { openPost } = useAdminInspector();
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const [decide, { isLoading }] = useDecideAdminAppealMutation();
  const meta = STATUS_META[appeal.status];
  const needsReason = decision === "reject" && note.trim().length < MIN_REJECT_REASON_LENGTH;

  const submit = async () => {
    if (!decision || needsReason) return;
    try {
      const res = await decide({ id: appeal.id, decision, note: note.trim() || undefined }).unwrap();
      toast.success(res.message);
      setDecision(null);
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || "Could not save the decision.");
    }
  };

  return (
    <li className="rounded-lg border border-gray-200 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <ParticipantCell person={appeal.member} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
            <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden />
            {meta.label}
          </span>
          {appeal.submitted_at_formatted && <span className="text-gray-400">Appealed {appeal.submitted_at_formatted}</span>}
        </div>
      </div>

      <div className="grid gap-4 px-4 py-3 md:grid-cols-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
            <EyeOff className="h-3.5 w-3.5" />
            Hidden post
          </p>
          {appeal.post ? (
            <>
              <p className="mt-1 line-clamp-3 break-words text-gray-800">
                {appeal.post.excerpt || <span className="italic text-gray-400">Media-only post</span>}
              </p>
              {appeal.post.hidden_reason && (
                <p className="mt-2 break-words text-xs text-gray-600">
                  <span className="font-medium text-gray-700">Hidden because:</span> {appeal.post.hidden_reason}
                </p>
              )}
              <button
                type="button"
                onClick={() => appeal.post && openPost(appeal.post.id)}
                className="mt-2 text-xs font-semibold text-[#04A1B7] hover:underline cursor-pointer"
              >
                View post
              </button>
            </>
          ) : (
            <p className="mt-1 italic text-gray-400">The post no longer exists.</p>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500">Member&apos;s appeal</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-gray-800">{appeal.message}</p>
        </div>
      </div>

      {/* The decision and exactly what the member was told. */}
      {appeal.status !== "pending" && (
        <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-3">
          <p className="text-xs text-gray-500">
            {appeal.status === "approved" ? "Approved" : "Rejected"} by {appeal.reviewer ?? "a moderator"}
            {appeal.decided_at_formatted ? ` · ${appeal.decided_at_formatted}` : ""}
          </p>
          <p className="mt-1.5 text-xs font-medium text-gray-500">Response sent to the member</p>
          {appeal.admin_note ? (
            <p className="mt-0.5 whitespace-pre-wrap break-words border-l-2 border-[#04A1B7]/50 pl-3 text-gray-800">{appeal.admin_note}</p>
          ) : (
            <p className="mt-0.5 italic text-gray-400">No response was written.</p>
          )}
        </div>
      )}

      {appeal.status === "pending" &&
        (decision ? (
          <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-3">
            <p className="text-xs font-semibold text-gray-800">
              {decision === "approve"
                ? "Approve: the post becomes visible again and the member is notified."
                : "Reject: the post stays hidden and the member receives your response."}
            </p>
            <textarea
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={needsReason}
              placeholder={decision === "reject" ? "Why the post stays hidden (sent to the member)" : "Message to the member (optional)"}
              className={`mt-2 w-full rounded-md border bg-white p-2 text-sm outline-none focus:ring-2 ${
                needsReason ? "border-red-300 focus:ring-red-100" : "border-gray-200 focus:border-[#04A1B7] focus:ring-[#04A1B7]/15"
              }`}
            />
            {needsReason && (
              <p className="mt-1 text-xs text-red-600">Write at least {MIN_REJECT_REASON_LENGTH} characters — the member is told why.</p>
            )}
            <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setDecision(null)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoading || needsReason}
                onClick={() => void submit()}
                className="rounded-lg bg-[#04A1B7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#038A9D] disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? "Saving…" : decision === "approve" ? "Approve & restore post" : "Reject appeal"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-4 py-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setDecision("reject")}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => setDecision("approve")}
              className="rounded-lg bg-[#04A1B7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#038A9D] cursor-pointer"
            >
              Approve &amp; restore
            </button>
          </div>
        ))}
    </li>
  );
}

"use client";

import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import {
  type AdminAppeal,
  type AppealStatusFilter,
  useDecideAdminAppealMutation,
  useGetAdminAppealsQuery,
} from "@/feature/slice/admin/reports/adminReportApi";
import { CheckCircle2, ChevronLeft, ChevronRight, EyeOff, Scale, XCircle } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { ParticipantCell } from "./ReportUi";

const STATUS_TABS: { id: AppealStatusFilter; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

/**
 * Members' requests to re-review a takedown. Approving restores the content;
 * either way the member is notified with the moderator's response.
 */
export default function AppealsQueue() {
  const [status, setStatus] = useState<AppealStatusFilter>("pending");
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminAppealsQuery({ status, page, per_page: 10 });
  const appeals = data?.data ?? [];
  const pagination = data?.pagination;
  const summary = data?.summary;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Members can appeal a hidden post once. Pending appeals are listed oldest first.
        </p>
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 p-1">
          {STATUS_TABS.map((tab) => {
            const count = tab.id === "all" ? undefined : summary?.[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatus(tab.id);
                  setPage(1);
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  status === tab.id ? "bg-[#04A1B7] font-semibold text-white" : "text-gray-600 hover:bg-white hover:text-gray-900"
                }`}
              >
                {tab.label}
                {count !== undefined && (
                  <span className={`rounded-full px-1.5 text-[10px] font-bold ${status === tab.id ? "bg-white/25" : "bg-gray-200 text-gray-600"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : isError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load appeals.{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
            Retry
          </button>
        </p>
      ) : appeals.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-200 bg-white py-14 text-center">
          <Scale className="h-9 w-9 text-gray-300" />
          <p className="mt-2 font-semibold text-gray-700">{status === "pending" ? "No appeals waiting" : "No appeals here"}</p>
          <p className="mt-1 text-xs text-gray-500">Appeals appear when a member asks for a hidden post to be reviewed again.</p>
        </div>
      ) : (
        <ul className={`space-y-3 ${isFetching ? "opacity-60" : ""}`}>
          {appeals.map((appeal) => (
            <AppealCard key={appeal.id} appeal={appeal} />
          ))}
        </ul>
      )}

      {pagination && pagination.last_page > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-gray-500">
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
  );
}

function AppealCard({ appeal }: { appeal: AdminAppeal }) {
  const { openPost } = useAdminInspector();
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const [decide, { isLoading }] = useDecideAdminAppealMutation();

  const submit = async () => {
    if (!decision) return;
    try {
      const res = await decide({ id: appeal.id, decision, note: note.trim() || undefined }).unwrap();
      toast.success(res.message);
      setDecision(null);
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || "Could not save the decision.");
    }
  };

  return (
    <li className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <ParticipantCell person={appeal.member} />
        <div className="flex items-center gap-2">
          {appeal.status === "pending" && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Pending</span>
          )}
          {appeal.status === "approved" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Approved
            </span>
          )}
          {appeal.status === "rejected" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
              <XCircle className="h-3 w-3" /> Rejected
            </span>
          )}
          <span className="text-xs text-gray-400">{appeal.submitted_at_formatted}</span>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
            <EyeOff className="h-3.5 w-3.5 text-rose-500" />
            Hidden post {appeal.post ? `#${appeal.post.id}` : ""}
          </p>
          {appeal.post ? (
            <>
              <p className="line-clamp-3 text-gray-700">{appeal.post.excerpt || <span className="italic text-gray-400">Media-only post</span>}</p>
              {appeal.post.hidden_reason && (
                <p className="mt-1.5 text-xs text-rose-700">
                  <span className="font-semibold">Hidden for:</span> {appeal.post.hidden_reason}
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
            <p className="italic text-gray-400">The post no longer exists.</p>
          )}
        </div>
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="mb-1 text-xs font-semibold text-gray-700">Member&apos;s appeal</p>
          <p className="whitespace-pre-wrap text-gray-800">{appeal.message}</p>
          {appeal.status !== "pending" && (
            <p className="mt-2 border-t border-gray-100 pt-2 text-xs text-gray-500">
              Decided by {appeal.reviewer ?? "a moderator"} · {appeal.decided_at_formatted}
              {appeal.admin_note ? ` — “${appeal.admin_note}”` : ""}
            </p>
          )}
        </div>
      </div>

      {appeal.status === "pending" &&
        (decision ? (
          <div
            className={`mt-3 rounded-lg border p-3 ${decision === "approve" ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200 bg-gray-50"}`}
          >
            <p className="text-xs font-semibold text-gray-800">
              {decision === "approve"
                ? "Approve: the post becomes visible again and the member is notified."
                : "Reject: the post stays hidden and the member is notified."}
            </p>
            <textarea
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Response to the member (optional)"
              className="mt-2 w-full rounded-md border border-gray-200 bg-white p-2 text-sm outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
            />
            <div className="mt-2 flex justify-end gap-2">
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
                disabled={isLoading}
                onClick={() => void submit()}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer ${
                  decision === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-gray-700 hover:bg-gray-800"
                }`}
              >
                {isLoading ? "Saving…" : decision === "approve" ? "Approve & restore post" : "Reject appeal"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex justify-end gap-2">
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
              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Approve &amp; restore
            </button>
          </div>
        ))}
    </li>
  );
}

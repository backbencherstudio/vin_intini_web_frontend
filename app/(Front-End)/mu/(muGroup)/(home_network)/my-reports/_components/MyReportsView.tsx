"use client";

import { type MyReport, useGetMyReportsQuery } from "@/feature/slice/report/reportSlice";
import { CheckCircle2, Clock, Flag, ShieldCheck, XCircle } from "lucide-react";
import { useState } from "react";

/**
 * The member's own reports and where each one stands (a "support inbox").
 * Only the outcome is shown — never the moderator's notes or the exact
 * action taken against the other member.
 */
export default function MyReportsView() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useGetMyReportsQuery({ page, per_page: 10 });
  const reports = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <div className="border-b border-borderColor pb-4">
        <h1 className="text-xl font-semibold text-headerColor">My reports</h1>
        <p className="mt-1 text-sm text-descriptionColor">
          Reports you&apos;ve sent to the Mind Unite Trust &amp; Safety team. Reports are confidential — the people you
          report are never told who reported them.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-xl border border-borderColor p-6 text-center text-sm text-descriptionColor">
          Could not load your reports.{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold text-primaryColor underline cursor-pointer">
            Try again
          </button>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-borderColor py-14 text-center">
          <ShieldCheck className="h-10 w-10 text-primaryColor" />
          <p className="mt-3 font-medium text-headerColor">You haven&apos;t reported anything</p>
          <p className="mt-1 max-w-sm text-sm text-descriptionColor">
            If you see something that goes against our Community Guidelines, use the Report option on the post,
            comment, profile or message.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </ul>
      )}

      {pagination && pagination.last_page > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-borderColor px-3 py-1.5 text-headerColor disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-descriptionColor">
            Page {pagination.current_page} of {pagination.last_page}
          </span>
          <button
            type="button"
            disabled={page >= pagination.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-borderColor px-3 py-1.5 text-headerColor disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function ReportRow({ report }: { report: MyReport }) {
  const status =
    report.state === "in_review"
      ? {
          icon: Clock,
          label: "In review",
          tone: "border-amber-200 bg-amber-50 text-amber-800",
          text: "Our team is reviewing this report. We'll notify you when there's an outcome.",
        }
      : report.outcome === "action_taken"
        ? {
            icon: CheckCircle2,
            label: "Action taken",
            tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
            text: "We found that it went against our Community Guidelines and took action. Thank you for reporting it.",
          }
        : report.outcome === "resolved"
          ? {
              icon: CheckCircle2,
              label: "Resolved",
              tone: "border-sky-200 bg-sky-50 text-sky-700",
              text: "We confirmed the issue and it has been addressed. Thank you for reporting it.",
            }
          : {
            icon: XCircle,
            label: "No violation found",
            tone: "border-slate-200 bg-slate-50 text-slate-700",
            text: "We reviewed it and it doesn't go against our Community Guidelines, so no action was taken.",
          };
  const StatusIcon = status.icon;

  return (
    <li className="rounded-xl border border-borderColor bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primaryColor/10 text-primaryColor">
            <Flag className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-headerColor">
              {report.type_label}
              {report.target_title ? <span className="font-normal text-descriptionColor"> · {report.target_title}</span> : null}
            </p>
            <p className="text-xs text-descriptionColor">
              {report.reason_label} · Sent {report.submitted_at_formatted}
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.tone}`}>
          <StatusIcon className="h-3.5 w-3.5" />
          {status.label}
        </span>
      </div>
      <p className="mt-2.5 text-sm text-descriptionColor">
        {status.text}
        {report.decided_at_formatted ? <span className="text-xs"> ({report.decided_at_formatted})</span> : null}
      </p>
      {report.details && (
        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-descriptionColor">
          <span className="font-medium">What you told us:</span> {report.details}
        </p>
      )}
    </li>
  );
}

"use client";

import {
  type AdminUserReport,
  type ModerationActionType,
  type UserReportStatus,
  useAssignAdminUserReportMutation,
  useGetAdminUserReportDetailsQuery,
  useGetAdminUserReportsQuery,
  useGetReportModeratorsQuery,
  useUpdateAdminUserReportNoteMutation,
  useUpdateAdminUserReportStatusMutation,
} from "@/feature/slice/admin/reports/adminReportApi";
import { useAdminInspector } from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { AlertTriangle, Ban, CheckCircle2, ChevronRight, Eye, MessageSquareText, RotateCcw, UserCheck, XCircle } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  EntityTypeBadge,
  MODERATION_ACTION_LABELS,
  ParticipantCell,
  PriorityBadge,
  ReasonBadge,
  ReportStatusBadge,
  TargetPreviewCard,
} from "./ReportUi";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { data?: { message?: string } })?.data?.message || fallback;

/**
 * Full review of one safety report — evidence, both parties, the reporter's
 * statement, conversation context, moderator note — and every decision an
 * admin can take on it. Used inside the admin inspector, so it can be opened
 * from the reports queue or straight from a user's Trust & Safety tab.
 */
export default function ReportReviewPanel({ reportId }: { reportId: number }) {
  const { data, isLoading, isError, error, refetch } = useGetAdminUserReportDetailsQuery(reportId);
  const report = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-3 py-1" aria-busy="true">
        <div className="h-6 w-2/3 animate-pulse rounded bg-gray-100" />
        <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
        <div className="grid gap-3 md:grid-cols-2">
          <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
        </div>
        <div className="h-28 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (isError || !report) {
    const notFound = (error as { status?: number } | undefined)?.status === 404;
    return (
      <div role="alert" className="py-10 text-center text-sm">
        <p className="text-red-600">{notFound ? "This report no longer exists." : "Could not load this report."}</p>
        {!notFound && (
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-[#04A1B7] px-4 py-2 font-medium text-white hover:bg-[#038A9D] cursor-pointer"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return <ReviewBody key={report.id} report={report} />;
}

type OutcomeId = "dismiss" | "resolve" | "remove" | "remove_suspend" | "suspend";

type Outcome = {
  id: OutcomeId;
  title: string;
  description: string;
  /** Text of the apply button. */
  cta: string;
  status: UserReportStatus;
  action?: ModerationActionType;
  destructive?: boolean;
};

/** Matches the backend: a removal or suspension needs a reason of at least this length. */
const MIN_SANCTION_REASON_LENGTH = 5;

function ReviewBody({ report }: { report: AdminUserReport }) {
  const [note, setNote] = useState(report.admin_note ?? "");
  const [choice, setChoice] = useState<OutcomeId | null>(null);
  const [updateStatus, { isLoading: isUpdating }] = useUpdateAdminUserReportStatusMutation();
  const [updateNote, { isLoading: isSavingNote }] = useUpdateAdminUserReportNoteMutation();

  const owner = report.reported_user;
  const ownerName = owner?.name ?? "the owner";
  const isOpen = report.status === "pending" || report.status === "reviewed";
  const isSanction = Boolean(report.moderation_action && report.moderation_action !== "none");
  const canRemoveTarget = report.reportable_type !== "user" && !report.target_preview?.is_removed;
  const canSuspendOwner = Boolean(owner && !owner.is_suspended && !owner.is_deleted);
  const target = (report.target_preview?.type_label || report.reportable_label || "content").toLowerCase();
  const noteChanged = note.trim() !== (report.admin_note ?? "");
  const related = report.open_related_reports ?? 0;
  const closesRelated =
    related > 0 ? ` Also closes ${related} other open report${related === 1 ? "" : "s"} on this ${target}.` : "";

  const outcomes: Outcome[] = [
    {
      id: "dismiss",
      title: "No violation",
      description: "Close the report. Nothing changes for the owner.",
      cta: "Dismiss report",
      status: "dismissed",
    },
    {
      id: "resolve",
      title: "Violation confirmed, no action needed",
      description: "Close the report without removing anything — e.g. the issue was already handled.",
      cta: "Resolve report",
      status: "resolved",
    },
  ];
  // Posts are hidden (reversible, appealable), groups suspended (reversible); comments and replies are deleted.
  const isGroup = report.reportable_type === "group";
  const removeVerb =
    report.reportable_type === "post"
      ? "Hide"
      : isGroup
        ? "Suspend"
        : report.reportable_type === "comment" || report.reportable_type === "reply"
          ? "Delete"
          : "Remove";
  const removeEffect =
    report.reportable_type === "post"
      ? "Hide the post from everyone. It can be restored, and the author can appeal."
      : isGroup
        ? "Hide the group and all its posts from members; nobody can join or post. It can be restored from Group Management."
        : `Take the ${target} down.`;

  if (canRemoveTarget) {
    outcomes.push({
      id: "remove",
      title: `${removeVerb} the ${target}`,
      description: `${removeEffect} The owner is told why, using your note.${closesRelated}`,
      cta: `${removeVerb} ${target}`,
      status: "resolved",
      action: "remove_content",
      destructive: true,
    });
  }
  if (canSuspendOwner) {
    outcomes.push(
      canRemoveTarget
        ? {
            id: "remove_suspend",
            title: isGroup ? `Suspend the group and ${ownerName}'s account` : `${removeVerb} the ${target} and suspend ${ownerName}`,
            description: `${removeEffect} Also sign ${ownerName} out of every device and block sign-in until reactivated. They are emailed the reason.${closesRelated}`,
            cta: isGroup ? "Suspend group & account" : `${removeVerb} & suspend`,
            status: "resolved",
            action: "remove_content_and_suspend_owner",
            destructive: true,
          }
        : {
            id: "suspend",
            title: `Suspend ${ownerName}`,
            description: `Sign ${ownerName} out of every device and block sign-in until reactivated. They are emailed the reason (your note).`,
            cta: "Suspend account",
            status: "resolved",
            action: "suspend_owner",
            destructive: true,
          },
    );
  }
  const selected = outcomes.find((outcome) => outcome.id === choice) ?? null;
  // A removal or suspension sends the note to the owner as the reason, so it is required.
  const needsReason = Boolean(selected?.destructive) && note.trim().length < MIN_SANCTION_REASON_LENGTH;

  const apply = async (status: UserReportStatus, action?: ModerationActionType) => {
    try {
      const res = await updateStatus({ id: report.id, status, admin_note: note.trim(), moderation_action: action }).unwrap();
      toast.success(res?.message || `Report marked as ${status}.`);
      setChoice(null);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update report."));
    }
  };

  const saveNote = async () => {
    try {
      await updateNote({ id: report.id, admin_note: note.trim() }).unwrap();
      toast.success("Moderation note saved.");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save note."));
    }
  };

  return (
    <div className="text-sm">
      <div className="space-y-5">
        {/* Summary line */}
        <div className="flex flex-wrap items-center gap-2">
          {!report.target_preview && <EntityTypeBadge type={report.reportable_type} label={report.reportable_label} />}
          {report.is_high_priority && <PriorityBadge />}
          <ReasonBadge reason={report.reason} label={report.reason_label} />
          <ReportStatusBadge status={report.status} />
          {Number(report.total_reports_on_target ?? 1) > 1 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
              <AlertTriangle className="h-3 w-3" />
              {report.total_reports_on_target} reports on this item
            </span>
          )}
          <span className="ml-auto text-xs text-gray-500">Submitted {report.created_at_formatted}</span>
        </div>

        {/* Assignment only matters while the report still needs a decision. */}
        {isOpen && <AssigneeControl report={report} />}

        {/* Outcome of a closed report */}
        {!isOpen && (
          <div
            className={`flex gap-2.5 rounded-lg border p-3 ${
              report.status === "resolved" ? "border-teal-200 bg-teal-50/60 text-teal-900" : "border-gray-200 bg-gray-50 text-gray-700"
            }`}
          >
            {report.status === "resolved" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0 space-y-2">
              <p>
                <span className="font-semibold capitalize">{report.status}</span>
                {report.moderation_action && MODERATION_ACTION_LABELS[report.moderation_action]
                  ? ` · ${MODERATION_ACTION_LABELS[report.moderation_action]}`
                  : ""}
                {report.reviewer ? ` — by ${report.reviewer.name}` : ""}
                {report.reviewed_at_formatted ? ` on ${report.reviewed_at_formatted}` : ""}
              </p>
              {/* The decision's reason is a record, not a draft: shown read-only once decided. */}
              {report.admin_note && (
                <div className="rounded-md border border-black/5 bg-white/70 px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
                    {isSanction ? "Reason sent to the owner" : "Moderator note (internal)"}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-gray-800">{report.admin_note}</p>
                </div>
              )}
            </div>
          </div>
        )}

        <Section title="Reported content">
          {report.target_preview ? (
            <TargetPreviewCard preview={report.target_preview} />
          ) : (
            <p className="text-gray-500">The reported item could not be loaded.</p>
          )}
        </Section>

        <Section title="People involved">
          <div className="grid divide-y divide-gray-100 rounded-xl border border-gray-200 md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-3.5">
              <p className="mb-2 text-xs text-gray-500">Reported account</p>
              <ParticipantCell person={owner} />
              {owner && (
                <p className="mt-2 text-xs text-gray-500">
                  {report.total_reports_against} report{report.total_reports_against === 1 ? "" : "s"} against this account
                </p>
              )}
            </div>
            <div className="p-3.5">
              <p className="mb-2 text-xs text-gray-500">Reported by</p>
              <ParticipantCell person={report.reporter} />
              <p className="mt-2 text-xs text-gray-500">
                {report.is_blocked_by_reporter ? "Has blocked the reported account" : "Has not blocked the reported account"}
              </p>
            </div>
          </div>
        </Section>

        <Section title="Reporter's statement">
          {report.details ? (
            <blockquote className="whitespace-pre-wrap border-l-2 border-gray-200 pl-3 leading-relaxed text-gray-800">
              {report.details}
            </blockquote>
          ) : (
            <p className="italic text-gray-400">No statement was added.</p>
          )}
        </Section>

        {(report.conversation_id || report.industry_conversation_id) && (
          <Section title="Conversation evidence" aside={report.industry_conversation_id ? "Company inbox thread" : "Direct chat thread"}>
            {report.recent_messages?.length ? (
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50/60 p-2.5">
                {report.recent_messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      m.is_reported_message ? "border-rose-300 bg-rose-50" : m.is_reported_user ? "border-red-100 bg-white" : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                      <span className={`flex items-center gap-1.5 font-semibold ${m.is_reported_user ? "text-red-700" : "text-gray-800"}`}>
                        {m.sender_name}
                        {m.is_reported_message && (
                          <span className="rounded bg-rose-600 px-1.5 text-[9px] font-bold uppercase tracking-wide text-white">Reported</span>
                        )}
                      </span>
                      <span className="text-[10px] text-gray-400">{m.created_at_formatted}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-gray-700">
                      {m.message || (m.file_name ? `[${m.type}] ${m.file_name}` : `[${m.type}]`)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-gray-400">
                <MessageSquareText className="h-3.5 w-3.5" /> No messages found in the linked conversation.
              </p>
            )}
          </Section>
        )}

        {isOpen && (
          <Section title="Decision">
            <fieldset className="space-y-2">
              <legend className="sr-only">Choose an outcome</legend>
              {outcomes.map((outcome) => {
                const active = choice === outcome.id;
                return (
                  <label
                    key={outcome.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                      active
                        ? outcome.destructive
                          ? "border-red-300 bg-red-50/60 ring-1 ring-red-200"
                          : "border-[#04A1B7] bg-[#04A1B7]/5 ring-1 ring-[#04A1B7]/30"
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`report-outcome-${report.id}`}
                      value={outcome.id}
                      checked={active}
                      onChange={() => setChoice(outcome.id)}
                      className={`mt-0.5 h-4 w-4 shrink-0 ${outcome.destructive ? "accent-red-600" : "accent-[#04A1B7]"}`}
                    />
                    <span>
                      <span className={`block font-medium ${outcome.destructive ? "text-red-700" : "text-gray-900"}`}>{outcome.title}</span>
                      <span className="mt-0.5 block text-xs text-gray-500">{outcome.description}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <p className="mt-2 text-xs text-gray-500">
              The reporter is told the outcome (never your note or who decided). Every decision is recorded in the audit log.
            </p>
          </Section>
        )}

        {isOpen && (
          <Section
            title="Moderator note"
            aside={
              noteChanged ? (
                <button
                  type="button"
                  disabled={isSavingNote}
                  onClick={() => void saveNote()}
                  className="font-semibold text-[#04A1B7] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {isSavingNote ? "Saving…" : "Save note only"}
                </button>
              ) : undefined
            }
          >
            <textarea
              aria-label="Moderator note"
              rows={3}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why you took this decision. Saved with the decision and used as the removal reason sent to the owner."
              aria-invalid={needsReason}
              className={`w-full rounded-lg border bg-white p-2.5 text-sm text-gray-800 outline-none focus:ring-2 ${
                needsReason
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                  : "border-gray-200 focus:border-[#04A1B7] focus:ring-[#04A1B7]/15"
              }`}
            />
            {needsReason && (
              <p className="mt-1 text-xs font-medium text-red-600">
                Write the reason for this decision (at least {MIN_SANCTION_REASON_LENGTH} characters). The owner receives it.
              </p>
            )}
          </Section>
        )}
      </div>

      {/* Sticky action bar — always reachable, even on long reports */}
      <div className="sticky -bottom-px z-10 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-white pb-1 pt-3">
        {isOpen ? (
          <>
            {report.status === "pending" ? (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void apply("reviewed")}
                title="Keep the report open but show it is being looked at"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Mark as in review
              </button>
            ) : (
              <span className="text-xs text-gray-500">In review{report.reviewer ? ` by ${report.reviewer.name}` : ""}</span>
            )}
            <button
              type="button"
              disabled={!selected || isUpdating || needsReason}
              title={needsReason ? "Write the reason in the moderator note first" : undefined}
              onClick={() => selected && !needsReason && void apply(selected.status, selected.action)}
              className={`inline-flex min-w-36 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                selected?.destructive ? "bg-red-600 hover:bg-red-700" : "bg-[#04A1B7] hover:bg-[#038A9D]"
              }`}
            >
              {selected?.destructive && <Ban className="h-3.5 w-3.5" />}
              {isUpdating ? "Applying…" : (selected?.cta ?? "Choose an outcome")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void apply("pending")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen report
            </button>
            <NextInQueue currentId={report.id} />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Who owns the report. Taking a report stops two moderators from working on
 * it at once; "Assigned to me" in the queue lists everything someone took.
 */
function AssigneeControl({ report }: { report: AdminUserReport }) {
  const { data } = useGetReportModeratorsQuery();
  const [assign, { isLoading }] = useAssignAdminUserReportMutation();
  const currentAdminId = data?.current_moderator_id ?? null;
  const moderators = data?.data ?? [];
  const assigneeId = report.assignee?.id ?? null;

  const change = async (nextId: number | null) => {
    try {
      const res = await assign({ id: report.id, assignee_id: nextId }).unwrap();
      toast.success(res.message);
    } catch (error) {
      toast.error(errorMessage(error, "Could not change the assignment."));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-100 bg-gray-50/70 px-3 py-2 text-xs">
      <UserCheck className="h-3.5 w-3.5 text-gray-400" />
      <span className="text-gray-600">{report.assignee ? `Assigned to ${report.assignee.name}` : "Not assigned to anyone"}</span>
      <div className="ml-auto flex items-center gap-2">
        {currentAdminId && assigneeId !== currentAdminId && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void change(currentAdminId)}
            className="font-semibold text-[#04A1B7] hover:underline disabled:opacity-50 cursor-pointer"
          >
            Assign to me
          </button>
        )}
        <select
          aria-label="Assign report to a moderator"
          disabled={isLoading}
          value={assigneeId === null ? "" : String(assigneeId)}
          onChange={(e) => void change(e.target.value === "" ? null : Number(e.target.value))}
          className="h-7 rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-700 outline-none focus:border-[#04A1B7] cursor-pointer"
        >
          <option value="">Unassigned</option>
          {moderators.map((moderator) => (
            <option key={moderator.id} value={String(moderator.id)}>
              {moderator.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** After a decision: jump straight to the oldest report still waiting in the queue. */
function NextInQueue({ currentId }: { currentId: number }) {
  const { openReport } = useAdminInspector();
  const { data, isFetching } = useGetAdminUserReportsQuery({ status: "open", sort: "priority", per_page: 2 });
  const next = data?.data.find((row) => row.id !== currentId);
  const remaining = data?.pagination.total ?? 0;

  if (!next) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {isFetching ? "Checking the queue…" : "Queue is clear — no open reports."}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openReport(next.id, { replace: true })}
      className="inline-flex items-center gap-1.5 rounded-lg bg-[#04A1B7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#038A9D] cursor-pointer"
    >
      Next open report
      <span className="rounded-full bg-white/25 px-1.5 text-[10px] font-bold">{remaining.toLocaleString()} left</span>
      <ChevronRight className="h-3.5 w-3.5" />
    </button>
  );
}

function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-gray-900">{title}</h3>
        {aside && <span className="text-xs text-gray-500">{aside}</span>}
      </div>
      {children}
    </section>
  );
}


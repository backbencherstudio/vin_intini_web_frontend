"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Briefcase,
  Building2,
  FileText,
  Flag,
  BookOpen,
  CheckCircle2,
  MessageSquare,
  MessageSquareWarning,
  Package,
  ShieldAlert,
  UserRound,
  UsersRound,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ReportableEntityType,
  ReportReasonValue,
  useSubmitReportMutation,
} from "@/feature/slice/report/reportSlice";

export interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportableType: ReportableEntityType;
  reportableId: number | string;
  targetTitle?: string | null;
  targetSubtitle?: string | null;
  ownerName?: string | null;
  canBlockOwner?: boolean;
  conversationId?: number | null;
  industryConversationId?: number | null;
  onSuccess?: (result: { report_id: number; blocked: boolean }) => void;
}

interface ReasonMeta {
  value: ReportReasonValue;
  label: string;
  description: string;
}

const ALL_REASONS: Record<ReportReasonValue, ReasonMeta> = {
  spam: {
    value: "spam",
    label: "Spam or Unsolicited Promotion",
    description: "Repetitive, automated, or misleading promotional behavior.",
  },
  harassment: {
    value: "harassment",
    label: "Harassment or Abuse",
    description: "Targeted intimidation, threats, insults, or unwanted contact.",
  },
  scam: {
    value: "scam",
    label: "Scam, Fraud, or Phishing",
    description: "Deceptive offers, fake jobs/products, or financial fraud.",
  },
  misinformation: {
    value: "misinformation",
    label: "Misleading or False Information",
    description: "Inaccurate scientific, medical, or factual claims.",
  },
  impersonation: {
    value: "impersonation",
    label: "Fake Profile or Impersonation",
    description: "Pretending to represent another person, researcher, or company.",
  },
  copyright: {
    value: "copyright",
    label: "Copyright or Plagiarism",
    description: "Unauthorized reuse of protected work, research, or assets.",
  },
  hate_speech: {
    value: "hate_speech",
    label: "Hate Speech or Discrimination",
    description: "Abusive language targeting protected groups or identities.",
  },
  inappropriate: {
    value: "inappropriate",
    label: "Inappropriate or Explicit Content",
    description: "Unsafe, graphic, or unprofessional community content.",
  },
  other: {
    value: "other",
    label: "Something Else",
    description: "Another Mind Unite community guideline or safety concern.",
  },
};

const REASON_ORDER_BY_TYPE: Record<ReportableEntityType, ReportReasonValue[]> = {
  post: [
    "misinformation",
    "spam",
    "harassment",
    "copyright",
    "hate_speech",
    "inappropriate",
    "scam",
    "other",
  ],
  job: [
    "scam",
    "misinformation",
    "spam",
    "impersonation",
    "hate_speech",
    "inappropriate",
    "other",
  ],
  product: [
    "scam",
    "misinformation",
    "copyright",
    "spam",
    "inappropriate",
    "impersonation",
    "other",
  ],
  publication: [
    "copyright",
    "misinformation",
    "spam",
    "inappropriate",
    "hate_speech",
    "other",
  ],
  industry: [
    "impersonation",
    "scam",
    "spam",
    "misinformation",
    "inappropriate",
    "other",
  ],
  user: [
    "impersonation",
    "harassment",
    "spam",
    "scam",
    "hate_speech",
    "inappropriate",
    "other",
  ],
  message: [
    "harassment",
    "scam",
    "spam",
    "hate_speech",
    "inappropriate",
    "impersonation",
    "other",
  ],
  industry_message: [
    "harassment",
    "scam",
    "spam",
    "hate_speech",
    "inappropriate",
    "impersonation",
    "other",
  ],
  comment: ["harassment", "hate_speech", "spam", "misinformation", "inappropriate", "scam", "other"],
  reply: ["harassment", "hate_speech", "spam", "misinformation", "inappropriate", "scam", "other"],
  group: ["hate_speech", "harassment", "scam", "spam", "misinformation", "inappropriate", "impersonation", "other"],
};

const TYPE_META: Record<
  ReportableEntityType,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  user: { label: "User Profile", Icon: UserRound },
  post: { label: "Post", Icon: FileText },
  job: { label: "Job Posting", Icon: Briefcase },
  product: { label: "Product", Icon: Package },
  publication: { label: "Publication", Icon: BookOpen },
  industry: { label: "Company / Industry", Icon: Building2 },
  message: { label: "Direct Message", Icon: MessageSquareWarning },
  industry_message: { label: "Company Message", Icon: MessageSquareWarning },
  comment: { label: "Comment", Icon: MessageSquare },
  reply: { label: "Reply", Icon: MessageSquare },
  group: { label: "Group", Icon: UsersRound },
};

export function ReportDialog({
  open,
  onOpenChange,
  reportableType,
  reportableId,
  targetTitle,
  targetSubtitle,
  ownerName,
  canBlockOwner = false,
  conversationId = null,
  industryConversationId = null,
  onSuccess,
}: ReportDialogProps) {
  const orderedReasons = useMemo(() => {
    const keys = REASON_ORDER_BY_TYPE[reportableType] || REASON_ORDER_BY_TYPE.user;
    return keys.map((key) => ALL_REASONS[key]);
  }, [reportableType]);

  const [reason, setReason] = useState<ReportReasonValue>(
    orderedReasons[0]?.value ?? "spam",
  );
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  // After a successful submit the dialog shows a confirmation instead of the form.
  const [submitted, setSubmitted] = useState<{ blocked: boolean } | null>(null);

  const effectiveReason = useMemo(
    () =>
      orderedReasons.some((o) => o.value === reason)
        ? reason
        : (orderedReasons[0]?.value ?? "spam"),
    [orderedReasons, reason],
  );

  const [submitReport, { isLoading }] = useSubmitReportMutation();

  const meta = TYPE_META[reportableType] ?? TYPE_META.user;
  const TypeIcon = meta.Icon;

  const detailsRequired = effectiveReason === "other";
  const detailsMissing = detailsRequired && details.trim().length === 0;

  const resetForm = () => {
    setReason(orderedReasons[0]?.value ?? "spam");
    setDetails("");
    setAlsoBlock(false);
    setSubmitted(null);
  };

  // Every time the dialog opens it starts from a clean form, even if the
  // parent closed it without going through handleOpenChange.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      resetForm();
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    // Escape / outside click must not close the dialog while the report is being sent.
    if (!nextOpen && isLoading) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportableId || detailsMissing) return;

    try {
      const response = await submitReport({
        reportable_type: reportableType,
        reportable_id: reportableId,
        reason: effectiveReason,
        details: details.trim() || undefined,
        conversation_id: conversationId ?? undefined,
        industry_conversation_id: industryConversationId ?? undefined,
        also_block: canBlockOwner ? alsoBlock : undefined,
      }).unwrap();

      onSuccess?.(response.data);
      setSubmitted({ blocked: Boolean(response?.data?.blocked) });
    } catch (error: unknown) {
      const errObj = error as {
        data?: { message?: string };
        message?: string;
      };
      toast.error(
        errObj?.data?.message ||
          errObj?.message ||
          "Could not submit report right now. Please try again.",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-xl max-h-[92vh] flex flex-col p-0 overflow-hidden gap-0 rounded-2xl border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-slate-100 shrink-0 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#04a1b7]/10 text-[#04a1b7]">
              <Flag className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Report {meta.label}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Confidential review by the Mind Unite Trust & Safety team.
              </DialogDescription>
            </div>
          </div>

          {(targetTitle || targetSubtitle) && (
            <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600">
                <TypeIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                {targetTitle && (
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {targetTitle}
                  </p>
                )}
                {targetSubtitle && (
                  <p className="truncate text-[11px] text-slate-500">
                    {targetSubtitle}
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded-full bg-[#04a1b7]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#04a1b7]">
                {meta.label}
              </span>
            </div>
          )}
        </DialogHeader>

        {submitted ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="mt-3 text-base font-semibold text-slate-900">Thanks for letting us know</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-600">
              Our Trust &amp; Safety team will review this {meta.label.toLowerCase()}. We&apos;ll notify you when
              there&apos;s an outcome — the person you reported won&apos;t know it was you.
              {submitted.blocked && ownerName ? ` You've also blocked ${ownerName}.` : ""}
            </p>
            <div className="mt-5 flex gap-2.5">
              <Link
                href="/mu/my-reports"
                onClick={() => handleOpenChange(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                View my reports
              </Link>
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="rounded-lg bg-[#04a1b7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#038a9d] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Why are you reporting this?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {orderedReasons.map((option) => {
                  const selected = effectiveReason === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setReason(option.value)}
                      className={`w-full text-left flex items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
                        selected
                          ? "border-[#04a1b7] bg-[#04a1b7]/[0.06] shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[#04a1b7] bg-[#04a1b7]"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {selected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800 leading-tight">
                          {option.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                          {option.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="report-details-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  {detailsRequired ? "Describe the problem" : "Additional context"}{" "}
                  <span className={`font-normal ${detailsRequired ? "text-red-500" : "text-slate-400"}`}>
                    {detailsRequired ? "(required)" : "(optional)"}
                  </span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {details.length}/1000
                </span>
              </div>
              <textarea
                id="report-details-input"
                rows={3}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share specific details or context that can help our moderators review faster..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#04a1b7] focus:outline-none focus:ring-2 focus:ring-[#04a1b7]/20 resize-none"
              />
            </div>

            {canBlockOwner && ownerName && (
              <label className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 cursor-pointer hover:bg-amber-50 transition-colors">
                <input
                  type="checkbox"
                  checked={alsoBlock}
                  onChange={(e) => setAlsoBlock(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#04a1b7] focus:ring-[#04a1b7] cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>Also block {ownerName}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    They won&apos;t be able to send you direct messages anymore.
                  </p>
                </div>
              </label>
            )}
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-100 bg-slate-50/70">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || detailsMissing}
              title={detailsMissing ? "Describe the problem to submit" : undefined}
              className="inline-flex items-center gap-2 rounded-lg bg-[#04a1b7] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#038a9d] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? "Submitting..." : "Submit Report"}
            </button>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ReportDialog;

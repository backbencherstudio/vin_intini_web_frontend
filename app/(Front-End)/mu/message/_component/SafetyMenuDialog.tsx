"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  useBlockUserMutation,
  useReportUserMutation,
  useUnblockUserMutation,
} from "@/feature/slice/message/messageSlice";
import { Ban, Flag, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { BsThreeDotsVertical } from "react-icons/bs";

interface SafetyMenuProps {
  targetUserId?: number | string | null;
  targetName?: string;
  isBlocked?: boolean;
  blockedByMe?: boolean;
  conversationId?: number | string;
  industryConversationId?: number | string;
  onSafetyUpdated?: () => void;
}

const REPORT_REASONS = [
  { value: "spam", label: "Spam or unwanted solicitation" },
  { value: "harassment", label: "Harassment or abusive behavior" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "scam", label: "Fraud or scam" },
  { value: "impersonation", label: "Impersonation" },
  { value: "other", label: "Other" },
];

export default function SafetyMenuDialog({
  targetUserId,
  targetName = "this user",
  isBlocked: _isBlocked = false,
  blockedByMe = false,
  conversationId,
  industryConversationId,
  onSafetyUpdated,
}: SafetyMenuProps) {
  void _isBlocked;
  const [blockUser, { isLoading: isBlocking }] = useBlockUserMutation();
  const [unblockUser, { isLoading: isUnblocking }] = useUnblockUserMutation();
  const [reportUser, { isLoading: isReporting }] = useReportUserMutation();

  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);

  if (!targetUserId) return null;

  const handleToggleBlock = async () => {
    try {
      if (blockedByMe) {
        await unblockUser(targetUserId).unwrap();
        toast.success(`Unblocked ${targetName}.`);
      } else {
        await blockUser(targetUserId).unwrap();
        toast.success(`Blocked ${targetName}.`);
      }
      onSafetyUpdated?.();
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not update block status.");
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await reportUser({
        userId: targetUserId,
        data: {
          reason,
          details: details.trim() || undefined,
          conversation_id: conversationId,
          industry_conversation_id: industryConversationId,
          also_block: alsoBlock,
        },
      }).unwrap();
      toast.success("Report submitted. Thank you for keeping Mind Unite safe.");
      setReportOpen(false);
      setDetails("");
      onSafetyUpdated?.();
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not submit report.");
    }
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-headerColor transition cursor-pointer"
            aria-label="Conversation safety options"
            title="Safety options"
          >
            <BsThreeDotsVertical className="w-4 h-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-200 shadow-lg">
          <DropdownMenuItem
            onClick={handleToggleBlock}
            disabled={isBlocking || isUnblocking}
            className="cursor-pointer flex items-center gap-2 text-sm"
          >
            {blockedByMe ? (
              <>
                <ShieldCheck className="w-4 h-4 text-primaryColor" />
                <span>Unblock User</span>
              </>
            ) : (
              <>
                <Ban className="w-4 h-4 text-red-500" />
                <span className="text-red-600">Block User</span>
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setReportOpen(true)}
            className="cursor-pointer flex items-center gap-2 text-sm text-amber-700"
          >
            <Flag className="w-4 h-4 text-amber-600" />
            <span>Report User</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Report {targetName}</DialogTitle>
            <DialogDescription>
              Help us keep Mind Unite safe. Reports are reviewed by our moderation team.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-headerColor">
                Reason
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-headerColor focus:border-primaryColor focus:outline-none"
              >
                {REPORT_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-headerColor">
                Additional details (optional)
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share any context that can help our team..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-headerColor focus:border-primaryColor focus:outline-none"
              />
            </div>
            {!blockedByMe && (
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoBlock}
                  onChange={(e) => setAlsoBlock(e.target.checked)}
                  className="rounded border-gray-300 text-primaryColor focus:ring-primaryColor"
                />
                <span>Also block {targetName} from messaging me</span>
              </label>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportOpen(false)}
                disabled={isReporting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isReporting}
                className="bg-primaryColor hover:bg-primaryColor/90 text-white"
              >
                {isReporting ? "Submitting…" : "Submit Report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

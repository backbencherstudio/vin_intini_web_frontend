"use client";

import ReportDialog from "@/components/reusable/ReportDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useBlockUserMutation,
  useUnblockUserMutation,
} from "@/feature/slice/message/messageSlice";
import { Ban, Flag, ShieldCheck } from "lucide-react";
import { useState } from "react";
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
  const [reportOpen, setReportOpen] = useState(false);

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
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(err ? e?.data?.message || "Could not update block status." : "Could not update block status.");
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
        <DropdownMenuContent
          align="end"
          className="w-48 bg-white border border-gray-200 shadow-lg"
        >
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
            <Flag className="w-4 h-4" />
            <span>Report User</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        reportableType="user"
        reportableId={targetUserId}
        targetTitle={targetName}
        targetSubtitle={
          industryConversationId
            ? "Company messaging conversation"
            : conversationId
              ? "Direct messaging conversation"
              : "User account"
        }
        ownerName={targetName}
        canBlockOwner={!blockedByMe}
        conversationId={conversationId ? Number(conversationId) : null}
        industryConversationId={
          industryConversationId ? Number(industryConversationId) : null
        }
        onSuccess={() => onSafetyUpdated?.()}
      />
    </>
  );
}

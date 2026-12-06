"use client";

import ReportDialog from "@/components/reusable/ReportDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Flag, MoreVertical } from "lucide-react";
import { useState } from "react";

interface PublicationActionMenuProps {
  reportableId: number | string;
  targetTitle?: string;
  targetSubtitle?: string;
}

/**
 * 3-dot dropdown menu housing publication moderation actions (Report).
 */
export default function PublicationActionMenu({
  reportableId,
  targetTitle,
  targetSubtitle,
}: PublicationActionMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={targetTitle ? `More options for ${targetTitle}` : "Publication options"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-descriptionColor hover:bg-gray-100 hover:text-headerColor transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44 rounded-xl border border-borderColor bg-white p-1.5 shadow-md"
        >
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              setReportOpen(true);
            }}
            className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900"
          >
            <Flag className="h-4 w-4 text-gray-600 shrink-0" />
            <span>Report publication</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        reportableType="publication"
        reportableId={reportableId}
        targetTitle={targetTitle}
        targetSubtitle={targetSubtitle}
      />
    </>
  );
}

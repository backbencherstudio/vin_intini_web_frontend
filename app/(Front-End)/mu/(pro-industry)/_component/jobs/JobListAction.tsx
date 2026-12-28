"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ExternalLink, Eye, Link2, MoreVertical, Pencil, Users } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { JobItem } from "./JobListCard";

const itemClass = "flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-sm text-descriptionColor";

/** Row actions of the company's job lists, behind one "more" button. */
function JobListAction({ row }: { row: JobItem }) {
  const canEdit = row.status?.toLowerCase() !== "rejected";
  const applicants = row.applications_count ?? 0;

  const copyLink = async () => {
    const url = `${window.location.origin}/mu/jobs-details/${row.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Job link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  return (
    <div className="flex justify-center px-3 py-4">
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${row.job_title ?? "job"}`}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-grayColor1 transition-colors outline-none hover:bg-gray-100 hover:text-headerColor focus-visible:ring-2 focus-visible:ring-primaryColor/30 data-[state=open]:bg-gray-100 data-[state=open]:text-headerColor"
          >
            <MoreVertical className="h-4.5 w-4.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="z-50 w-52 bg-white p-1 shadow-lg">
          <DropdownMenuItem asChild className={itemClass}>
            <Link href={`/mu/job-listing/${row.id}/job-details`}>
              <Eye className="h-4 w-4" />
              View details
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={itemClass}>
            <Link href={`/mu/job-listing/${row.id}/applicants`}>
              <Users className="h-4 w-4" />
              View applicants
              <span className="ml-auto text-xs text-grayColor1">{applicants}</span>
            </Link>
          </DropdownMenuItem>
          {canEdit && (
            <DropdownMenuItem asChild className={itemClass}>
              <Link href={`/mu/job-listing/${row.id}/edit`}>
                <Pencil className="h-4 w-4" />
                Edit job
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className={itemClass}>
            <Link href={`/mu/jobs-details/${row.id}`}>
              <ExternalLink className="h-4 w-4" />
              View as candidate
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={copyLink}>
            <Link2 className="h-4 w-4" />
            Copy job link
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default JobListAction;

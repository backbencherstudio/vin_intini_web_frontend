import { formatBadge } from "@/lib/jobStatusHelper";
import { format } from "date-fns";
import { CalendarClock, Eye, MapPin, Users } from "lucide-react";
import Link from "next/link";
import JobListAction from "./JobListAction";
import { JobItem } from "./JobListCard";
import JobStatusChange from "./JobStatusChange";

/** Shared table header look for the company's job lists. */
export const JOB_LIST_TABLE_HEADER = {
  position: "justify-start" as const,
  padding: "12px 20px",
  bg: "#F8FAFC",
  text: "#6B7280",
  fontWeight: "600",
  fontSize: "12px",
  rounded: "0px",
};

export const JOB_LIST_ROW_STYLE = {
  hover: true,
  hoverbg: "hover:bg-[#F9FAFB]",
  border: "border-b border-gray-100",
};

function closingLabel(endDate?: string | null): string | null {
  if (!endDate) return null;
  const date = new Date(endDate);
  if (Number.isNaN(date.getTime())) return null;
  return `${date < new Date() ? "Closed" : "Closes"} ${format(date, "MMM d, yyyy")}`;
}

/** Columns of the company's job lists (active and archived). */
export function buildJobListColumns() {
  return [
    {
      label: "Job",
      accessor: "job_title",
      width: "360px",
      position: "justify-start",
      formatter: (_: unknown, row: JobItem) => {
        const badges = row.badges && row.badges.length > 0 ? row.badges : [];
        const closing = closingLabel(row.announcement_end_date);
        return (
          <div className="min-w-0 px-5 py-4">
            <Link
              href={`/mu/job-listing/${row.id}/job-details`}
              title={row.job_title}
              className="block max-w-[340px] truncate text-sm font-semibold text-headerColor transition-colors hover:text-primaryColor"
            >
              {row.job_title}
            </Link>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {row.job_id && (
                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-descriptionColor">
                  #{row.job_id}
                </span>
              )}
              {badges.map((badge, idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-gray-200 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-grayColor1"
                >
                  {formatBadge(badge)}
                </span>
              ))}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-grayColor1">
              <span className="inline-flex items-center gap-1" title={row.location || undefined}>
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[200px] truncate">{row.location || "Location not set"}</span>
              </span>
              {closing && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  {closing}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      label: "Views",
      accessor: "views_count",
      width: "90px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => (
        <div className="flex items-center justify-center gap-1.5 px-4 py-4 text-sm font-medium text-descriptionColor">
          <Eye className="h-4 w-4 shrink-0 text-grayColor1" />
          <span>{(row.views_count ?? 0).toLocaleString()}</span>
        </div>
      ),
    },
    {
      label: "Applicants",
      accessor: "applications_count",
      width: "110px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => {
        const count = row.applications_count ?? 0;
        return (
          <div className="flex justify-center px-4 py-4">
            <Link
              href={`/mu/job-listing/${row.id}/applicants`}
              title="View applicants"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold transition-colors ${
                count > 0
                  ? "bg-primaryColor/10 text-primaryColor hover:bg-primaryColor/20"
                  : "text-grayColor1 hover:bg-gray-100"
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              {count.toLocaleString()}
            </Link>
          </div>
        );
      },
    },
    {
      label: "Status",
      accessor: "status",
      width: "140px",
      position: "justify-center",
      formatter: (value: string, row: JobItem) => <JobStatusChange value={value} row={row} />,
    },
    {
      // A blank, not an empty string, so the header cell keeps its height and background.
      label: "\u00a0",
      accessor: "action",
      width: "64px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => <JobListAction row={row} />,
    },
  ];
}

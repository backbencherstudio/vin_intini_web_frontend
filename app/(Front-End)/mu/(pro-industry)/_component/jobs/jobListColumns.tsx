import {
  MobileCardFact,
  type MobileCardConfig,
} from "@/components/reusable/DynamicTable";
import { formatBadge } from "@/lib/jobStatusHelper";
import { differenceInCalendarDays, format } from "date-fns";
import { CalendarClock, Eye, MapPin, Users } from "lucide-react";
import Link from "next/link";
import JobListAction from "./JobListAction";
import { JobItem } from "./JobListCard";
import JobStatusChange from "./JobStatusChange";

/** Shared table header look for the company's job lists. */
export const JOB_LIST_TABLE_HEADER = {
  position: "justify-start" as const,
  padding: "11px 16px",
  bg: "#F8FAFC",
  text: "#64748B",
  fontWeight: "600",
  fontSize: "12px",
  rounded: "0px",
};

export const JOB_LIST_ROW_STYLE = {
  hover: true,
  hoverbg: "hover:bg-[#F8FCFD]",
  border: "border-b border-gray-100",
};

function initials(name?: string): string {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/** The closing date with how long is left, coloured by urgency. */
function Deadline({ endDate }: { endDate?: string | null }) {
  const date = endDate ? new Date(endDate) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return <span className="text-xs text-grayColor1">No deadline</span>;
  }
  const daysLeft = differenceInCalendarDays(date, new Date());
  const chip =
    daysLeft < 0
      ? { text: "Ended", className: "bg-red-50 text-red-600" }
      : daysLeft === 0
        ? { text: "Ends today", className: "bg-amber-50 text-amber-700" }
        : daysLeft <= 7
          ? { text: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`, className: "bg-amber-50 text-amber-700" }
          : { text: `${daysLeft} days left`, className: "bg-emerald-50 text-emerald-700" };

  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-sm font-medium whitespace-nowrap text-headerColor">{format(date, "MMM d, yyyy")}</span>
      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${chip.className}`}>
        {chip.text}
      </span>
    </div>
  );
}

/** The closing date on one line for a phone card: "Jan 14, 2027 · 12 days left". */
function DeadlineInline({ endDate }: { endDate?: string | null }) {
  const date = endDate ? new Date(endDate) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return <MobileCardFact icon={<CalendarClock />} label="No deadline" />;
  }
  const daysLeft = differenceInCalendarDays(date, new Date());
  const note =
    daysLeft < 0
      ? { text: "Ended", className: "text-red-600" }
      : daysLeft === 0
        ? { text: "Ends today", className: "text-amber-700" }
        : {
            text: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`,
            className: daysLeft <= 7 ? "text-amber-700" : "text-emerald-700",
          };
  return (
    <MobileCardFact
      icon={<CalendarClock />}
      label={
        <>
          {format(date, "MMM d, yyyy")} ·{" "}
          <span className={`font-medium ${note.className}`}>{note.text}</span>
        </>
      }
    />
  );
}

/** How a job row looks as a card on a phone (DynamicTable mobileCard). */
export const JOB_LIST_MOBILE_CARD: MobileCardConfig = {
  primary: "job_title",
  actions: "action",
  status: "status",
  meta: (row: JobItem) => (
    <>
      <MobileCardFact icon={<MapPin />} label={row.location || "Not set"} />
      <DeadlineInline endDate={row.announcement_end_date} />
    </>
  ),
  aside: (row: JobItem) => {
    const applicants = row.applications_count ?? 0;
    return (
      <>
        <MobileCardFact
          icon={<Eye />}
          value={(row.views_count ?? 0).toLocaleString()}
          label="views"
        />
        <Link
          href={`/mu/job-listing/${row.id}/applicants`}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs tabular-nums ${
            applicants > 0
              ? "bg-primaryColor/10 font-semibold text-primaryColor"
              : "bg-slate-100 text-descriptionColor"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          {applicants.toLocaleString()} {applicants === 1 ? "applicant" : "applicants"}
        </Link>
      </>
    );
  },
};

/** Columns of the company's job lists (active and archived). */
export function buildJobListColumns({ page = 1, pageSize = 10 }: { page?: number; pageSize?: number } = {}) {
  return [
    {
      label: "#",
      accessor: "sl",
      width: "56px",
      position: "justify-center",
      formatter: (_: unknown, __: JobItem, index: number) => (
        <div className="px-3 text-center text-sm font-medium text-grayColor1 tabular-nums">
          {(page - 1) * pageSize + index + 1}
        </div>
      ),
    },
    {
      label: "Job",
      accessor: "job_title",
      width: "330px",
      position: "justify-start",
      formatter: (_: unknown, row: JobItem) => {
        const badges = row.badges && row.badges.length > 0 ? row.badges : [];
        return (
          <div className="flex min-w-0 items-center gap-3 px-4 py-4">
            {row.industry_logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.industry_logo}
                alt=""
                className="h-11 w-11 shrink-0 rounded-xl border border-gray-100 bg-white object-cover"
              />
            ) : (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primaryColor/10 text-sm font-bold text-primaryColor">
                {initials(row.industry_name)}
              </span>
            )}
            <div className="min-w-0">
              <Link
                href={`/mu/job-listing/${row.id}/job-details`}
                title={row.job_title}
                className="block max-w-[280px] truncate text-sm font-semibold text-headerColor transition-colors hover:text-primaryColor"
              >
                {row.job_title}
              </Link>
              <div className="mt-0.5 text-xs text-grayColor1">
                Job ID <span className="font-semibold text-descriptionColor">{row.job_id}</span>
              </div>
              {badges.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {badges.map((badge, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-[#475569]"
                    >
                      {formatBadge(badge)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      label: "Location",
      accessor: "location",
      width: "170px",
      position: "justify-start",
      formatter: (_: unknown, row: JobItem) => (
        <div className="flex items-start gap-1.5 px-4 py-4 text-sm text-descriptionColor">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-grayColor1" />
          <span className="line-clamp-2">{row.location || "Not set"}</span>
        </div>
      ),
    },
    {
      label: "Deadline",
      accessor: "announcement_end_date",
      width: "130px",
      position: "justify-start",
      formatter: (_: unknown, row: JobItem) => (
        <div className="px-4 py-4">
          <Deadline endDate={row.announcement_end_date} />
        </div>
      ),
    },
    {
      label: "Views",
      accessor: "views_count",
      width: "80px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => (
        <div className="flex items-center justify-center gap-1.5 px-3 py-4 text-sm font-medium text-descriptionColor tabular-nums">
          <Eye className="h-4 w-4 shrink-0 text-grayColor1" />
          {(row.views_count ?? 0).toLocaleString()}
        </div>
      ),
    },
    {
      label: "Applicants",
      accessor: "applications_count",
      width: "100px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => {
        const count = row.applications_count ?? 0;
        return (
          <div className="flex justify-center px-3 py-4">
            <Link
              href={`/mu/job-listing/${row.id}/applicants`}
              title="View applicants"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums transition-colors ${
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
      width: "130px",
      position: "justify-center",
      formatter: (value: string, row: JobItem) => <JobStatusChange value={value} row={row} />,
    },
    {
      // A blank, not an empty string, so the header cell keeps its height and background.
      label: "\u00a0",
      accessor: "action",
      width: "56px",
      position: "justify-center",
      formatter: (_: unknown, row: JobItem) => <JobListAction row={row} />,
    },
  ];
}

/** "Showing 1-10 of 24 jobs" bar above a job list table. */
export function JobListTableBar({
  title,
  page,
  pageSize,
  shown,
  total,
}: {
  title: string;
  page: number;
  pageSize: number;
  shown: number;
  total: number;
}) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = (page - 1) * pageSize + shown;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3.5">
      <h3 className="text-base font-semibold text-headerColor">{title}</h3>
      <p className="text-xs text-grayColor1 tabular-nums">
        Showing <span className="font-semibold text-descriptionColor">{from}–{to}</span> of{" "}
        <span className="font-semibold text-descriptionColor">{total}</span> jobs
      </p>
    </div>
  );
}

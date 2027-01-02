"use client";

import CommonStatusDropdown from "@/components/reusable/CommonStatusDropdown";
import DynamicTable, { MobileCardFact } from "@/components/reusable/DynamicTable";
import { OpenEyeIcon } from "@/public/svgIcons/Icons";
import { Eye, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatBadge } from "@/lib/jobStatusHelper";

interface RecentJobsListProps {
  recentJobs?: any[];
  /** While the dashboard loads: grey rows shaped like the table. */
  loading?: boolean;
}

export default function RecentJobsList({
  recentJobs = [],
  loading = false,
}: RecentJobsListProps) {
  const recentJobsColumns = [
    {
      label: "Job Title",
      accessor: "job_title",
      width: "330px",
      formatter: (_: any, row: any) => (
        <div className="flex items-center gap-3 py-2 px-3">
          <div className="w-10 h-10 rounded-full bg-bgColor border border-borderColor/60 overflow-hidden shrink-0 flex items-center justify-center">
            {row.industry_logo ? (
              <Image
                src={row.industry_logo}
                alt={row.industry_name || "Company"}
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-primaryColor">
                {(row.industry_name || row.job_title || "J").charAt(0)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <Link
              href={`/mu/job-listing/${row.id}/job-details`}
              className="block w-full max-w-82.5 text-sm font-semibold text-headerColor hover:text-primaryColor truncate transition-colors"
              
            >
              {row.job_title}
            </Link>

            <p className="mt-0.5 truncate text-xs text-grayColor1">
              {row.industry_name}
            </p>
            {row?.location && (
              <div className="mt-0.5 flex items-center gap-1 text-xs text-descriptionColor">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-grayColor1" />
                <span className="max-w-56 truncate">{row.location}</span>
              </div>
            )}
          </div>
        </div>
      ),
    },

    {
      label: "Type & Badges",
      accessor: "badges",
      formatter: (badges: string[]) => (
        <div className="flex flex-wrap items-center gap-1 px-3">
          {(badges || []).map((badge, idx) => (
            <span
              key={idx}
              className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-[#475569]"
            >
              {formatBadge(badge)}
            </span>
          ))}
        </div>
      ),
    },
    // {
    //   label: "Location",
    //   accessor: "location",
    //   formatter: (val: any) => (
    //     <div className="flex items-center gap-1 text-xs text-descriptionColor px-3">
    //       <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
    //       <span className="truncate max-w-40">{val || "Remote"}</span>
    //     </div>
    //   ),
    // },
    {
      label: "Status",
      accessor: "status",
      formatter: (val: any) => (
        <div className="px-3">
          <CommonStatusDropdown
            value={val === "published" ? "active" : val}
            readOnly
          />
        </div>
      ),
    },
    {
      label: "Metrics",
      accessor: "applications_count",
      formatter: (_: any, row: any) => (
        <div className="text-sm text-descriptionColor space-y-0.5 px-3">
          <p className="flex items-center gap-1 font-medium text-headerColor">
            <Users className="w-3.5 h-3.5 text-primaryColor" />
            <span>{row.applications_count || 0} Applicants</span>
          </p>
          <p className="flex items-center gap-1 text-gray-400">
            <Eye className="w-3.5 h-3.5" />
            <span>{row.views_count || 0} Views</span>
          </p>
        </div>
      ),
    },
    {
      label: "Action",
      accessor: "actions",
      position: "justify-end",
      formatter: (_: any, row: any) => (
        <div className="flex items-center justify-end gap-2 pr-3">
          <Link
            href={`/mu/job-listing/${row.id}/job-details`}
            className="p-1.5 rounded-lg border border-borderColor hover:bg-primaryColor text-grayColor1 hover:text-whiteColor transition-colors"
            title="View Job"
          >
            <OpenEyeIcon className="w-4 h-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-headerColor">
            Recent Job Listings
          </h2>
          <p className="text-xs text-descriptionColor mt-0.5">
            Overview of your most recently published positions
          </p>
        </div>
        <Link
          href="/mu/job-listing"
          className="shrink-0 whitespace-nowrap text-sm font-medium text-headerColor border border-borderColor px-4 py-1.5 rounded-sm hover:bg-bgColor transition-colors"
        >
          View All
        </Link>
      </div>

      {/* A panel around the table on tablets and up, like Job Listings; phones show boxed cards instead. */}
      <div className="md:overflow-hidden md:rounded-2xl md:border md:border-gray-200/80 md:bg-white md:shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <DynamicTable
          mobileCard={{
            boxed: true,
            // Same look as the Job Listings cards: logo, title, company, small tags.
            primary: (row: any) => (
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-white">
                  {row.industry_logo ? (
                    <Image
                      src={row.industry_logo}
                      alt={row.industry_name || "Company"}
                      width={44}
                      height={44}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-bold text-primaryColor">
                      {(row.industry_name || row.job_title || "J").charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/mu/job-listing/${row.id}/job-details`}
                    title={row.job_title}
                    className="block truncate text-sm font-semibold text-headerColor transition-colors hover:text-primaryColor"
                  >
                    {row.job_title}
                  </Link>
                  {row.industry_name && (
                    <p className="mt-0.5 truncate text-xs text-grayColor1">{row.industry_name}</p>
                  )}
                  {(row.badges || []).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {(row.badges as string[]).map((badge, idx) => (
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
            ),
            actions: (row: any) => (
              <Link
                href={`/mu/job-listing/${row.id}/job-details`}
                title="View job"
                aria-label="View job"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-grayColor1 transition-colors hover:bg-gray-100 hover:text-primaryColor"
              >
                <OpenEyeIcon className="h-4.5 w-4.5" />
              </Link>
            ),
            meta: (row: any) =>
              row.location ? <MobileCardFact icon={<MapPin />} label={row.location} /> : null,
            status: "status",
            aside: (row: any) => (
              <>
                <MobileCardFact
                  icon={<Eye />}
                  value={(row.views_count || 0).toLocaleString()}
                  label="views"
                />
                <MobileCardFact
                  icon={<Users />}
                  value={(row.applications_count || 0).toLocaleString()}
                  label={row.applications_count === 1 ? "applicant" : "applicants"}
                />
              </>
            ),
          }}
          columns={recentJobsColumns}
          data={recentJobs}
          loading={loading}
          loadingRows={3}
          tableMinWidth="960px"
          header={{
            bg: "#F8FAFC",
            padding: "11px 14px",
            text: "#64748B",
            fontWeight: "600",
            fontSize: "12px",
          }}
          rowStyle={{
            hover: true,
            hoverbg: "hover:bg-gray-50/70",
            border: "border-b last:border-b-0 border-x-0 border-borderColor/60",
          }}
          noDataMessage="No recent job listings found."
        />
      </div>
    </div>
  );
}

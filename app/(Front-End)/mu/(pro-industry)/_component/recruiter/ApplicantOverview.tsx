"use client";

import DynamicTable from "@/components/reusable/DynamicTable";
import { getBadgeConfig } from "@/public/demoData/RealData";
import { OpenEyeIcon } from "@/public/svgIcons/Icons";
import Image from "next/image";
import Link from "next/link";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";

interface ApplicantOverviewProps {
  recentApplicants?: any[];
}

export default function ApplicantOverview({
  recentApplicants = [],
}: ApplicantOverviewProps) {
  const applicantColumns = [
    {
      label: "Job",
      accessor: "job_title",
      sortable: false,
      formatter: (_: any, row: any) => (
        <div className="min-w-0 max-w-56 px-3 py-2">
          {row.job_post_id ? (
            <Link
              href={`/mu/job-listing/${row.job_post_id}/job-details`}
              title={row.job_title}
              className="block truncate text-sm font-semibold text-headerColor hover:text-primaryColor transition-colors"
            >
              {row.job_title || "Untitled job"}
            </Link>
          ) : (
            <span className="block truncate text-sm font-semibold text-headerColor">{row.job_title || "—"}</span>
          )}
          {row.job_id && (
            <span className="mt-0.5 block text-xs text-grayColor1">
              Job ID <span className="font-medium text-descriptionColor">{String(row.job_id).replace(/^#/, "")}</span>
            </span>
          )}
        </div>
      ),
    },
    {
      label: "Applicant Name",
      accessor: "applicant_name",
      formatter: (_: any, row: any) => (
        <div className="flex items-center gap-3 py-2 px-3">
          <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
            {row.applicant_avatar ? (
              <Image
                src={row.applicant_avatar}
                alt={row.applicant_name}
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-emerald-600">
                {row.applicant_name?.charAt(0) || "A"}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-1">
              {row.applicant_username || row.applicant_id ? (
                <Link
                  href={`/mu/profile/${row.applicant_username || row.applicant_id}`}
                  title={`View ${row.applicant_name}'s profile`}
                  className="text-sm font-semibold text-headerColor truncate hover:text-primaryColor hover:underline transition-colors"
                >
                  {row.applicant_name}
                </Link>
              ) : (
                <p className="text-sm font-semibold text-headerColor truncate">{row.applicant_name}</p>
              )}
              <VerifiedBadge show={row.has_verified_badge} className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs text-descriptionColor truncate mt-0.5">
              {row.applicant_email}
            </p>
          </div>
        </div>
      ),
    },
    {
      // The applicant's own current position, as in the job's applicants list.
      label: "Position",
      accessor: "applicant_position",
      formatter: (val: any) => (
        <span className="text-sm text-headerColor wrap-break-word max-w-50 font-medium px-3">
          {val || "—"}
        </span>
      ),
    },
    {
      label: "Applied On",
      accessor: "applied_on",
      formatter: (val: any) => (
        <span className="text-sm text-descriptionColor px-3">{val}</span>
      ),
    },
    {
      label: "Network",
      accessor: "network",
      formatter: (val: any) => (
        <span className="text-sm text-descriptionColor capitalize px-3">
          {val}
        </span>
      ),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      formatter: (value: any, row: any) => (
        <p
          className={`px-3 py-1 text-sm rounded-sm text-center border whitespace-nowrap leading-[140%] ${getBadgeConfig(row.status)?.colorClass}`}
        >
          {getBadgeConfig(row.status)?.label || value}
        </p>
      ),
    },
    {
      label: "Action",
      accessor: "action",
      position: "justify-center",
      formatter: (_, row: any) => (
        <div className="flex items-center justify-center gap-3 px-3">
          <Link
            href={`/mu/job-listing/applicant/${row?.id}?status=all`}
            className="text-gray-400 hover:text-primaryColor transition-colors cursor-pointer"
            title="View application"
          >
            <OpenEyeIcon className="w-4 h-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-headerColor">
            Applicant Overview
          </h2>
          <p className="text-xs text-descriptionColor mt-0.5">
            Review and manage latest candidate applications across all jobs
          </p>
        </div>
        {/* <Link
          href="/mu/job-listing"
          className="text-sm font-medium text-headerColor border border-borderColor px-4 py-1.5 rounded-sm hover:bg-bgColor transition-colors"
        >
          View All
        </Link> */}
      </div>

      <div className="overflow-hidden ">
        <DynamicTable
          columns={applicantColumns}
          tableMinWidth="960px"
          data={recentApplicants}
          header={{
            bg: "#F9FAFB",
            padding: "12px 14px",
            text: "#4B5563",
            fontWeight: "600",
            fontSize: "13px",
          }}
          rowStyle={{
            hover: true,
            hoverbg: "hover:bg-gray-50/70",
            border: "border-b border-x-0 border-borderColor/60",
          }}
          noDataMessage="No recent applicants found."
        />
      </div>
    </div>
  );
}

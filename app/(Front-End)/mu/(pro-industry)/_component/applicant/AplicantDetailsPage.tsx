"use client";

import DynamicTable, { MobileCardFact } from "@/components/reusable/DynamicTable";
import Pagination from "@/components/reusable/Pagination";

import { useGetAllJobApplicantsQuery } from "@/feature/slice/jobs/jobSlice";
import { ApplicantItemType } from "@/lib/type";
import { OpenEyeIcon } from "@/public/svgIcons/Icons";
import { Briefcase, CalendarDays, Hash, Network } from "lucide-react";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useMemo, useState } from "react";
import { HiOutlineSelector } from "react-icons/hi";
import AllJobList from "../jobs/AllJobList";
import EmptyJobs from "../jobs/EmptyJobs";
import ApplicantStatusUpdate from "./ApplicantStatusUpdate";
import ApplicantsFilter from "./ApplicantsFilter";
import { formatApplicationId } from "@/lib/jobStatusHelper";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import emptyImage from "@/public/empty_user.jpg";

/** The applicant's member profile, by username (falls back to id). */
function applicantProfileHref(row: ApplicantItemType): string | null {
  const user = row.applicant_username || row.applicant_id;
  return user ? `/mu/profile/${user}` : null;
}

export interface AplicantDetailsPageProps {
  id?: string | number;
}

export default function AplicantDetailsPage({
  id,
}: AplicantDetailsPageProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useParams();
  const jobId = id || (params?.id as string | number) || 1;

  const urlStatus = searchParams.get("status");
  const urlSearch = searchParams.get("search");
  const urlPage = searchParams.get("page") || searchParams.get("current_page");
  const urlLimit = searchParams.get("limit");

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // Construct query params for API
  const queryParams = useMemo(() => {
    const p: Record<string, any> = {
      current_page: urlPage ? Number(urlPage) : currentPage,
      limit: urlLimit ? Number(urlLimit) : limit,
    };
    if (urlStatus && urlStatus !== "all") {
      p.status = urlStatus;
    }
    if (urlSearch?.trim()) {
      p.search = urlSearch.trim();
    }
    return p;
  }, [urlPage, currentPage, urlLimit, limit, urlStatus, urlSearch]);

  // Fetch job applicants from API
  const {
    data: responseData,
    isLoading,
    isError,
    refetch,
  } = useGetAllJobApplicantsQuery(
    { id: jobId, params: queryParams },
    { skip: !jobId },
  );

  const rawApplicants: ApplicantItemType[] = useMemo(() => {
    return (responseData?.data || []) as ApplicantItemType[];
  }, [responseData]);

  const totalCount = responseData?.total ?? rawApplicants.length;
  const totalPages =
    responseData?.last_page ?? Math.max(1, Math.ceil(totalCount / limit));

  const renderHeaderLabel = (text: string, sortable: boolean = true) => (
    <div className="flex items-center gap-1.5 font-medium text-xs md:text-sm text-gray-500 whitespace-nowrap">
      <span>{text}</span>
      {sortable && (
        <HiOutlineSelector className="w-3.5 h-3.5 text-gray-400 shrink-0" />
      )}
    </div>
  );

  // DynamicTable Columns Configuration
  const columns = [
    {
      label: (
        <span className="font-medium text-xs md:text-sm text-gray-500">
          SL
        </span>
      ),
      accessor: "sl",
      width: "60px",
      position: "justify-center",
      formatter: (_: any, __: any, index: number) => {
        const pageNum = urlPage ? Number(urlPage) : currentPage;
        const limitNum = urlLimit ? Number(urlLimit) : limit;
        const serialNumber = (pageNum - 1) * limitNum + index + 1;
        return (
          <div className="px-3 text-center font-medium text-descriptionColor text-sm">
            {serialNumber}
          </div>
        );
      },
    },
    {
      label: renderHeaderLabel("Application ID"),
      accessor: "application_id",
      width: "140px",
      position: "justify-start",
      formatter: (_: any, row: ApplicantItemType) => (
        <div className="px-4 py-3.5 text-sm text-descriptionColor font-medium whitespace-nowrap">
          {formatApplicationId(row.application_id || row.id) || (row.id ? `#${row.id}` : "-")}
        </div>
      ),
    },
    {
      label: renderHeaderLabel("Applicant Name"),
      accessor: "applicant_name",

      position: "justify-start",
      formatter: (_: any, row: ApplicantItemType) => (
        <div className="flex items-center gap-2 px-4 py-3.5">
          <div className="w-10 h-10 rounded-full bg-[#dcf4f2] text-[#009dae] flex items-center justify-center shrink-0 overflow-hidden border border-gray-100 font-semibold text-xs">
            <img
              src={row.avatar || emptyImage.src}
              alt={row.applicant_name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-1">
              {applicantProfileHref(row) ? (
                <Link
                  href={applicantProfileHref(row)!}
                  onClick={(e) => e.stopPropagation()}
                  className="text-sm font-semibold text-headerColor truncate hover:text-primaryColor hover:underline transition-colors"
                  title={`View ${row.applicant_name}'s profile`}
                >
                  {row.applicant_name}
                </Link>
              ) : (
                <h4 className="text-sm font-semibold text-headerColor truncate" title={row.applicant_name}>
                  {row.applicant_name}
                </h4>
              )}
              <VerifiedBadge show={row.has_verified_badge} className="h-3.5 w-3.5" />
            </div>
            <p
              className="text-xs text-descriptionColor truncate mt-0.5"
              title={row.email}
            >
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      label: renderHeaderLabel("Position"),
      accessor: "position",
      position: "justify-start",
      formatter: (_: any, row: ApplicantItemType) => (
        <div
          className="px-4 py-3.5 text-sm wrap-break-word max-w-45 text-descriptionColor truncate"
          title={row.position}
        >
          {row.position || "N/A"}
        </div>
      ),
    },
    {
      label: renderHeaderLabel("Applied On"),
      accessor: "applied_on",

      position: "justify-start",
      formatter: (_: any, row: ApplicantItemType) => (
        <div className="px-4 py-3.5 text-sm text-descriptionColor whitespace-nowrap">
          {row.applied_on || "N/A"}
        </div>
      ),
    },
    {
      label: renderHeaderLabel("Network"),
      accessor: "network",

      position: "justify-start",
      formatter: (_: any, row: ApplicantItemType) => (
        <div className="px-4 py-3.5 text-sm text-descriptionColor whitespace-nowrap">
          {row.network || "N/A"}
        </div>
      ),
    },
    {
      label: (
        <span className="font-medium text-xs md:text-sm text-gray-500">
          Status
        </span>
      ),
      accessor: "status",

      position: "justify-center",
      formatter: (_: any, row: ApplicantItemType) => (
        <ApplicantStatusUpdate row={row} />
      ),
    },
    {
      label: (
        <span className="font-medium text-xs md:text-sm text-gray-500">
          Action
        </span>
      ),
      accessor: "action",

      position: "justify-center",
      formatter: (_: any, row: ApplicantItemType) => (
        <div className="flex items-center justify-center gap-2.5 px-4 py-3.5">
          <Link
            href={`/mu/job-listing/applicant/${row.id}?status=${urlStatus || "all"}`}
            className="p-1 rounded text-gray-400 hover:text-primaryColor transition-colors cursor-pointer"
            title="View Applicant"
            aria-label="view applicant"
          >
            <OpenEyeIcon className="w-4.5 h-4.5" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full pb-10 mt-4 border p-2 md:p-4 rounded-xl">
      {/* Top Filter Bar */}
      <ApplicantsFilter status_count={responseData?.status_counts} />
      {/* Content Section */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-grayColor2 p-8 text-center my-4">
          <div className="animate-spin w-8 h-8 border-3 border-primaryColor border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm text-descriptionColor">Loading applicants...</p>
        </div>
      ) : isError ? (
        <AllJobList />
      ) : rawApplicants.length === 0 ? (
        <EmptyJobs
          clearAllFilters={() => {
            router.replace(pathname, { scroll: false });
          }}
        />
      ) : (
        /* Dynamic Table */
        <div className="bg-white rounded-xl border border-grayColor2 overflow-hidden shadow-xs">
          <DynamicTable
            mobileCard={{
            primary: "applicant_name",
            actions: "action",
            status: "status",
            meta: (row: ApplicantItemType) => (
              <>
                <MobileCardFact
                  icon={<Hash />}
                  label={formatApplicationId(row.application_id || row.id) || (row.id ? `#${row.id}` : "-")}
                />
                {row.position && <MobileCardFact icon={<Briefcase />} label={row.position} />}
                {row.applied_on && <MobileCardFact icon={<CalendarDays />} label={row.applied_on} />}
                {row.network && <MobileCardFact icon={<Network />} label={row.network} />}
              </>
            ),
          }}
            columns={columns}
            data={rawApplicants}
            header={{
              position: "justify-start",
              padding: "14px 16px",
              bg: "#F8FAFC",
              text: "#4B5563",
              fontWeight: "600",
              fontSize: "13px",
              rounded: "0px",
            }}
            rowStyle={{
              hover: true,
              hoverbg: "hover:bg-[#F9FAFB]",
              border: "border-b border-gray-100",
            }}
            noDataMessage="No applicants found."
          />
        </div>
      )}

      {/* Pagination Component */}
      {!isLoading && !isError && totalCount > 0 && (
        <div className="mt-5">
          <Pagination
            page={urlPage ? Number(urlPage) : currentPage}
            pageSize={urlLimit ? Number(urlLimit) : limit}
            total={totalCount}
            totalPages={totalPages}
            onPageChange={(p) => {
              setCurrentPage(p);
              const params = new URLSearchParams(searchParams.toString());
              params.set("page", String(p));
              router.replace(`${pathname}?${params.toString()}`, {
                scroll: false,
              });
            }}
            showPageSize={true}
            onPageSizeChange={(sz) => {
              setLimit(sz);
              setCurrentPage(1);
              const params = new URLSearchParams(searchParams.toString());
              params.set("limit", String(sz));
              params.set("page", "1");
              router.replace(`${pathname}?${params.toString()}`, {
                scroll: false,
              });
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </div>
      )}
    </div>
  );
}

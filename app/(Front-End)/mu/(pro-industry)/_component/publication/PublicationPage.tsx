"use client";

import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable from "@/components/reusable/DynamicTable";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import Pagination from "@/components/reusable/Pagination";
import Search from "@/components/reusable/Search";
import { useGetMyPublicationsQuery } from "@/feature/slice/jobs/publicationSlice";
import {
  ApplicantIcon,
  OpenEyeIcon,
  PublicationsMenueIcon,
} from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
import { ArrowUpRight, Calendar1, FileText, Plus, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import PublicationAction from "./PublicationAction";
import PublicationStatusUpdate from "./PublicationStatusUpdate";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import {
  PUBLICATION_FILTER_STATUS_OPTIONS,
  getPublicationCategoryLabel,
} from "@/lib/publicationStatus";
import PublicationViewModal from "./PublicationViewModal";

const NETWORK_FILTER_OPTIONS = [
  { value: "all", label: "All Networks" },
  { value: "psychology", label: "Psychology" },
  { value: "neuroscience", label: "Neuroscience" },
];

export default function PublicationPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchQuery = searchParams?.get("search") || "";
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [previewPublicationId, setPreviewPublicationId] = useState<
    number | string | null
  >(null);
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const isPremiumPlan = userProfileData?.subscription?.plan_type === "premium";
  const isPremiumView = Boolean(isPremiumPlan || pathname?.includes("/premium"));
  // After the plan ends: publications stay listed and can be deleted, not edited, boosted or added to.
  const isAdminUser = Boolean(
    userProfileData?.user?.role?.toLowerCase()?.includes("admin"),
  );
  const canManage =
    !userProfileData ||
    isAdminUser ||
    Boolean(userProfileData?.subscription?.is_subscribed);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, networkFilter, statusFilter]);

  // API Queries
  const {
    data: myPublicationsResponse,
    isLoading: isMyPublicationsLoading,
    isFetching: isMyPublicationsFetching,
  } = useGetMyPublicationsQuery({
    page: currentPage,
    per_page: perPage,
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    ...(networkFilter !== "all" ? { network_type: networkFilter } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  });

  const publicationsList: any[] = myPublicationsResponse?.data || [];
  const pagination = myPublicationsResponse?.pagination;
  const insightCards = myPublicationsResponse?.cards;

  // Top Stat Cards configuration
  const stateCards: CommonStateCardProps[] = [
    {
      title: "All Publications",
      total: insightCards?.total_publications?.total ?? 0,
      badgeText: insightCards?.total_publications?.growth ?? "+0%",
      isPositive: insightCards?.total_publications?.is_positive ?? true,
      growthText: "vs last month",

      icon: PublicationsMenueIcon,
      iconBg: "bg-[#E6F8F6]",
      iconColor: "text-primaryColor",
    },
    {
      title: "Active Publications",
      total: insightCards?.active_publications?.total ?? 0,
      badgeText: insightCards?.active_publications?.growth ?? "+0%",
      isPositive: insightCards?.active_publications?.is_positive ?? true,
      growthText: "vs last month",

      icon: ApplicantIcon,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      title: "Publication Views",
      total: insightCards?.publications_views?.total ?? 0,
      badgeText: insightCards?.publications_views?.growth ?? "+0%",
      isPositive: insightCards?.publications_views?.is_positive ?? true,
      growthText: "vs last month",

      icon: OpenEyeIcon,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
    },
    {
      title: "Boost Impressions",
      total:
        insightCards?.boost_impressions?.total ??
        insightCards?.total_impressions?.total ??
        0,
      badgeText: insightCards?.boost_impressions?.growth ?? "0 Boosted",
      isPositive: true,
      growthText: "active campaigns",

      icon: Zap,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
    },
  ];

  // Table Columns Definition matching senior UI/UX standard
  const columns = [
    {
      label: "#",
      accessor: "no",
      position: "justify-center",
      width: "48px",
      formatter: (_: any, __: any, index: number) => (
        <span className="text-xs font-medium text-descriptionColor tabular-nums text-center block">
          {(currentPage - 1) * perPage + index + 1}
        </span>
      ),
    },
    {
      label: "Publications",
      accessor: "title",
      position: "justify-start",
      width: "275px",
      formatter: (_: any, row: any) => {
        const isBoosted = Boolean(
          row.is_boosted || (row.boost_days_left && row.boost_days_left > 0)
        );
        const boostText =
          row.boost_remaining_text ||
          (row.boost_days_left ? `${row.boost_days_left} days left` : "Boosted");
        const network = String(row.network_type || "psychology").toLowerCase();
        const isPsychology = network === "psychology";
        const isNeuroscience = network === "neuroscience";

        return (
          <div className="flex items-start gap-3 py-2.5 px-2 min-w-0 max-w-[275px] sm:max-w-[305px]">
            {/* Visual Icon / Document Thumbnail */}
            <div
              className={`w-9 h-9 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${
                isBoosted
                  ? "bg-purple-50 border-purple-200 text-purple-600"
                  : "bg-[#E6F8F6] border-[#b2e7e2]/70 text-primaryColor"
              }`}
            >
              <FileText
                className={`w-4 h-4 ${
                  isBoosted ? "text-purple-600" : "text-primaryColor"
                }`}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setPreviewPublicationId(row.id)}
                  title={row.title}
                  className="text-left font-semibold text-sm text-headerColor hover:text-primaryColor transition-colors truncate max-w-[170px] sm:max-w-[215px] cursor-pointer"
                >
                  {row.title || "Untitled Publication"}
                </button>
                {row.website_url && (
                  <a
                    href={row.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open external source link"
                    className="text-gray-400 hover:text-primaryColor transition-colors shrink-0"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {(row.publication_type || row.publication_focus) && (
                <div className="flex items-center gap-1.5 text-xs text-descriptionColor min-w-0 max-w-[205px] sm:max-w-[235px]">
                  {row.publication_type && (
                    <span className="truncate">
                      {row.publication_type_label ||
                        getPublicationCategoryLabel(row.publication_type)}
                    </span>
                  )}
                  {row.publication_type && row.publication_focus && (
                    <span className="text-gray-300 shrink-0">•</span>
                  )}
                  {row.publication_focus && (
                    <span className="font-medium text-headerColor/75 truncate">
                      {row.publication_focus}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span
                  className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize whitespace-nowrap ${
                    isPsychology
                      ? "bg-orengeColor/10 text-orengeColor border border-orengeColor/25"
                      : isNeuroscience
                        ? "bg-blueColor/10 text-blueColor border border-blueColor/25"
                        : "bg-primaryColor/10 text-primaryColor border border-primaryColor/25"
                  }`}
                >
                  {row.network_type || "Psychology"}
                </span>

                {isBoosted ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 whitespace-nowrap shrink-0">
                    <Zap className="w-2.5 h-2.5 fill-purple-600 text-purple-600" />
                    <span>
                      {boostText && boostText.toLowerCase() !== "boosted"
                        ? `Boosted • ${boostText}`
                        : "Boosted"}
                    </span>
                  </span>
                ) : (row.is_new_release || row.badge === "New Release") ? (
                  <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 whitespace-nowrap shrink-0">
                    New Release
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      label: "Publish Date",
      accessor: "created_at",
      position: "justify-start",
      width: "125px",
      formatter: (val: string) => (
        <div className="flex items-center gap-1.5 px-2 text-xs font-medium text-descriptionColor whitespace-nowrap tabular-nums">
          <Calendar1 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          <span>{val ? dayjs(val).format("DD MMM YYYY") : "—"}</span>
        </div>
      ),
    },
    {
      label: "Views",
      accessor: "views_count",
      position: "justify-center",
      width: "85px",
      formatter: (val: any, row: any) => {
        const isBoosted = Boolean(row.is_boosted || row.is_sponsored);
        return (
          <div
            className="flex flex-col items-center justify-center px-2 cursor-default"
            title={
              isBoosted
                ? `${(val ?? 0).toLocaleString()} total views • ${(row.unique_views_count ?? 0).toLocaleString()} unique • ${(row.impressions_count ?? 0).toLocaleString()} impressions • ${(row.clicks_count ?? 0).toLocaleString()} clicks`
                : `${(val ?? 0).toLocaleString()} total views • ${(row.unique_views_count ?? 0).toLocaleString()} unique`
            }
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-headerColor tabular-nums whitespace-nowrap">
              <OpenEyeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
              <span>{(val ?? 0).toLocaleString()}</span>
            </div>
            {row.unique_views_count !== undefined && (
              <span className="text-[10px] font-medium text-descriptionColor tabular-nums whitespace-nowrap">
                {Number(row.unique_views_count ?? 0).toLocaleString()} unique
              </span>
            )}
          </div>
        );
      },
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "195px",
      formatter: (_: string, row: any) => <PublicationStatusUpdate row={row} />,
    },
    {
      label: "Action",
      accessor: "actions",
      position: "justify-end",
      width: "205px",
      formatter: (_: any, row: any) => (
        <PublicationAction
          ispremium={isPremiumView}
          row={row}
          canManage={canManage}
        />
      ),
    },
  ];

  return (
    <div className="w-full space-y-7 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor">
            {isPremiumView
              ? "Research Publications"
              : "Industry Pro Publication"}
          </h1>
          <p className="text-sm sm:text-base text-descriptionColor mt-1">
            {isPremiumView
              ? "Submit, manage, and track your clinical and academic research publications."
              : "Add your publications in Health Industry"}
          </p>
        </div>

        <div className="shrink-0 self-start sm:self-auto">
          <Link
            href={
              !canManage
                ? `/mu/subscription?plan_type=${isPremiumView ? "premium" : "industry"}&billing=monthly`
                : isPremiumView
                  ? `/mu/premium/publications/create`
                  : `/mu/publications/create`
            }
            className="h-10 inline-flex items-center gap-1.5 bg-primaryColor hover:bg-primaryColor/90 text-white px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer shadow-xs active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>{canManage ? "Add a New Publication" : "Subscribe to publish"}</span>
          </Link>
        </div>
      </div>

      {!canManage && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Your plan has ended. Your publications stay on Mind Unite and you can
          still delete them, but editing, boosting or adding new ones needs a{" "}
          {isPremiumView ? "Premium" : "Industry Pro"} plan.
        </div>
      )}

      {/* Top Stat Cards using CommonStateCard (layout="split") */}
      {isMyPublicationsLoading && !publicationsList.length ? (
        <StateCardSkleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {stateCards.map((card) => (
            <CommonStateCard key={card.title} {...card} />
          ))}
        </div>
      )}

      {/* Unified Publication Listings Panel */}
      <div className="bg-white rounded-2xl border border-borderColor/80 shadow-xs overflow-hidden">
        {/* Panel Header Toolbar */}
        <div className="px-5 py-4 border-b border-borderColor/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-headerColor">
            Your Publication Listings
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="w-full sm:w-56">
              <Search placeHolder="Search publications..." className="w-full h-9.5" />
            </div>

            <div className="w-full sm:w-40">
              <SelecteInputField
                value={networkFilter}
                onChange={(val) => setNetworkFilter(val)}
                options={NETWORK_FILTER_OPTIONS}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
              />
            </div>

            <div className="w-full sm:w-40">
              <SelecteInputField
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={PUBLICATION_FILTER_STATUS_OPTIONS}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Table */}
        <DynamicTable
          columns={columns}
          data={publicationsList}
          tableMinWidth="820px"
          header={{
            bg: "#F8FAFC",
            padding: "12px 16px",
            text: "#64748B",
            fontWeight: "600",
            fontSize: "12px",
          }}
          rowStyle={{
            hover: true,
            hoverbg: "hover:bg-slate-50/70",
            border:
              "border-b last:border-b-0 border-x-0 border-borderColor/60",
          }}
          noDataMessage={
            isMyPublicationsLoading || isMyPublicationsFetching
              ? "Loading publications..."
              : "No publications found. Click 'Add a New Publication' to create your first article."
          }
        />

        {/* Panel Footer Pagination */}
        {pagination && pagination.total > 0 && (
          <div className="px-5 py-3.5 border-t border-borderColor/60 bg-[#FAFBFD]">
            <Pagination
              page={currentPage}
              pageSize={perPage}
              total={pagination.total}
              totalPages={pagination.last_page || 1}
              onPageChange={(page) => setCurrentPage(page)}
              showPageSize={true}
              onPageSizeChange={(size) => {
                setPerPage(size);
                setCurrentPage(1);
              }}
              pageSizeOptions={[10, 20, 30, 50]}
            />
          </div>
        )}
      </div>

      {previewPublicationId && (
        <PublicationViewModal
          open={Boolean(previewPublicationId)}
          setOpen={(open) => {
            if (!open) setPreviewPublicationId(null);
          }}
          publicationId={previewPublicationId}
        />
      )}
    </div>
  );
}

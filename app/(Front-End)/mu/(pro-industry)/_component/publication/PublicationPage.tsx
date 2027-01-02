"use client";

import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable, { MobileCardFact } from "@/components/reusable/DynamicTable";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import Pagination from "@/components/reusable/Pagination";
import Search from "@/components/reusable/Search";
import { useGetMyPublicationsQuery } from "@/feature/slice/jobs/publicationSlice";
import {
  ApplicantIcon,
  LikeIcon,
  OpenEyeIcon,
  PublicationsMenueIcon,
} from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
import { CalendarDays, FileText, Plus, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import PublicationAction, {
  isPublicationBoosted,
  PublicationBoostCell,
} from "./PublicationAction";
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
  const { data: userProfileData, isLoading: isProfileLoading } =
    useGetUserProfileQuery("user");
  const isPremiumPlan = userProfileData?.subscription?.plan_type === "premium";
  const isPremiumView = Boolean(isPremiumPlan || pathname?.includes("/premium"));
  // After the plan ends: publications stay listed and can be deleted, not edited, boosted or added to.
  const isAdminUser = Boolean(
    userProfileData?.user?.role?.toLowerCase()?.includes("admin"),
  );
  // Row actions stay locked until the plan is known, so a lapsed plan never flashes working buttons;
  // the "plan ended" notice only shows once we know for sure.
  const canManage =
    isAdminUser || Boolean(userProfileData?.subscription?.is_subscribed);
  const planEnded = !isProfileLoading && Boolean(userProfileData) && !canManage;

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

  const listPage = pagination?.current_page || currentPage;
  const listPageSize = pagination?.per_page || perPage;
  const listTotal = pagination?.total ?? publicationsList.length;
  const listFrom = listTotal === 0 ? 0 : (listPage - 1) * listPageSize + 1;
  const listTo = (listPage - 1) * listPageSize + publicationsList.length;
  const hasFilters =
    Boolean(searchQuery.trim()) || networkFilter !== "all" || statusFilter !== "all";

  const columns = [
    {
      label: "#",
      accessor: "no",
      position: "justify-center",
      width: "52px",
      formatter: (_: any, __: any, index: number) => (
        <span className="text-xs font-medium text-descriptionColor tabular-nums text-center block">
          {(listPage - 1) * listPageSize + index + 1}
        </span>
      ),
    },
    {
      label: "Publication",
      accessor: "title",
      position: "justify-start",
      width: "330px",
      formatter: (_: any, row: any) => {
        const isBoosted = isPublicationBoosted(row);
        const network = String(row.network_type || "").toLowerCase();
        const fileType = String(row.file_extension || "").toUpperCase();
        const authors: string[] = Array.isArray(row.authors)
          ? row.authors.filter(Boolean)
          : [];
        const typeLabel = row.publication_type
          ? row.publication_type_label || getPublicationCategoryLabel(row.publication_type)
          : null;
        const focuses: string[] = Array.isArray(row.publication_focuses)
          ? row.publication_focuses
          : [];
        const isNewRelease = !isBoosted && (row.is_new_release || row.badge === "New Release");

        return (
          <div className="flex items-center gap-3 py-3 px-2 min-w-0 max-w-[350px]">
            <div
              className={`relative w-11 h-12 rounded-lg border flex items-center justify-center shrink-0 ${
                isBoosted
                  ? "bg-purple-50 border-purple-200 text-purple-600 ring-2 ring-purple-100"
                  : "bg-[#E6F8F6] border-[#b2e7e2]/70 text-primaryColor"
              }`}
            >
              <FileText className="w-5 h-5" />
              {fileType && (
                <span className="absolute -bottom-1.5 rounded bg-headerColor px-1 text-[8px] font-bold leading-3.5 tracking-wide text-white">
                  {fileType}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setPreviewPublicationId(row.id)}
                title={row.title}
                className="block max-w-full truncate text-left text-sm font-semibold text-headerColor hover:text-primaryColor transition-colors cursor-pointer"
              >
                {row.title || "Untitled Publication"}
              </button>
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[11px] text-grayColor1">
                {row.publication_id && (
                  <span className="shrink-0 whitespace-nowrap">
                    ID{" "}
                    <span className="font-semibold text-descriptionColor">{row.publication_id}</span>
                  </span>
                )}
                {row.publication_id && authors.length > 0 && <span className="shrink-0">·</span>}
                {authors.length > 0 && (
                  <span className="truncate" title={authors.join(", ")}>
                    By {authors.join(", ")}
                  </span>
                )}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                {network && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold capitalize whitespace-nowrap ${
                      network === "psychology"
                        ? "bg-orengeColor/10 text-orengeColor"
                        : "bg-blueColor/10 text-blueColor"
                    }`}
                  >
                    {network}
                  </span>
                )}
                {typeLabel && (
                  <span
                    className="inline-flex max-w-[170px] items-center truncate rounded-full bg-slate-100 px-2 py-0.5 font-medium whitespace-nowrap text-slate-700"
                    title={focuses.length ? `${typeLabel} — ${focuses.join(", ")}` : typeLabel}
                  >
                    {typeLabel}
                  </span>
                )}
                {isNewRelease && (
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold whitespace-nowrap text-amber-700">
                    New Release
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "170px",
      formatter: (_: string, row: any) => <PublicationStatusUpdate row={row} />,
    },
    {
      label: "Promotion",
      accessor: "is_boosted",
      position: "justify-center",
      width: "150px",
      formatter: (_: any, row: any) => (
        <PublicationBoostCell row={row} ispremium={isPremiumView} canManage={canManage} />
      ),
    },
    {
      label: "Views",
      accessor: "views_count",
      position: "justify-center",
      width: "100px",
      formatter: (val: any, row: any) => {
        const views = Number(val ?? 0);
        // A visitor is counted once, a view every time, so there are never more unique visitors than views.
        const unique = Math.min(Number(row.unique_views_count ?? 0), views);
        return (
          <div
            className="flex flex-col items-center justify-center px-2 cursor-default"
            title={`${views.toLocaleString()} views by ${unique.toLocaleString()} unique visitors`}
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-headerColor tabular-nums whitespace-nowrap">
              <OpenEyeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
              <span>{views.toLocaleString()}</span>
            </div>
            <span className="text-[11px] font-medium text-grayColor1 tabular-nums whitespace-nowrap">
              {unique.toLocaleString()} unique
            </span>
          </div>
        );
      },
    },
    {
      label: "Likes",
      accessor: "likes_count",
      position: "justify-center",
      width: "80px",
      formatter: (val: any) => (
        <div className="flex items-center justify-center gap-1.5 px-2 text-sm font-semibold text-headerColor tabular-nums whitespace-nowrap">
          <LikeIcon className="w-3.5 h-3.5 text-descriptionColor shrink-0" />
          <span>{Number(val ?? 0).toLocaleString()}</span>
        </div>
      ),
    },
    {
      label: "Published",
      accessor: "created_at",
      position: "justify-center",
      width: "120px",
      formatter: (val: string) => (
        <span
          title={val ? dayjs(val).format("DD MMM YYYY, h:mm A") : undefined}
          className="flex items-center justify-center gap-1.5 px-2 text-xs font-medium text-descriptionColor whitespace-nowrap tabular-nums"
        >
          <CalendarDays className="w-3.5 h-3.5 text-grayColor1 shrink-0" />
          {val ? dayjs(val).format("MMM D, YYYY") : "—"}
        </span>
      ),
    },
    {
      label: "\u00a0",
      accessor: "actions",
      position: "justify-center",
      width: "56px",
      formatter: (_: any, row: any) => (
        <PublicationAction ispremium={isPremiumView} row={row} canManage={canManage} />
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
              planEnded
                ? `/mu/subscription?plan_type=${isPremiumView ? "premium" : "industry"}&billing=monthly`
                : isPremiumView
                  ? `/mu/premium/publications/create`
                  : `/mu/publications/create`
            }
            className="h-10 inline-flex items-center gap-1.5 bg-primaryColor hover:bg-primaryColor/90 text-white px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer shadow-xs active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>{planEnded ? "Subscribe to publish" : "Add a New Publication"}</span>
          </Link>
        </div>
      </div>

      {planEnded && (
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
          <div>
            <h2 className="text-base sm:text-lg font-bold text-headerColor">
              Your Publication Listings
            </h2>
            <p className="mt-0.5 text-xs text-grayColor1 tabular-nums">
              {listTotal === 0 ? (
                "No publications to show"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-descriptionColor">
                    {listFrom}–{listTo}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-descriptionColor">{listTotal}</span>{" "}
                  {listTotal === 1 ? "publication" : "publications"}
                </>
              )}
            </p>
          </div>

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
                lockScroll={false}
              />
            </div>

            <div className="w-full sm:w-40">
              <SelecteInputField
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={PUBLICATION_FILTER_STATUS_OPTIONS}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
                lockScroll={false}
              />
            </div>
          </div>
        </div>

        {/* Dynamic Table */}
        <DynamicTable
          mobileCard={{
              primary: "title",
              actions: "actions",
              status: "status",
              aside: "is_boosted",
              meta: (row: any) => {
                const views = Number(row.views_count ?? 0);
                return (
                  <>
                    <MobileCardFact
                      icon={<OpenEyeIcon />}
                      value={views.toLocaleString()}
                      label={`views · ${Math.min(Number(row.unique_views_count ?? 0), views).toLocaleString()} unique`}
                    />
                    <MobileCardFact
                      icon={<LikeIcon />}
                      value={Number(row.likes_count ?? 0).toLocaleString()}
                      label="likes"
                    />
                    {row.created_at && (
                      <MobileCardFact
                        icon={<CalendarDays />}
                        label={dayjs(row.created_at).format("MMM D, YYYY")}
                      />
                    )}
                  </>
                );
              },
            }}
          columns={columns}
          data={publicationsList}
          tableMinWidth="1000px"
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
              : hasFilters
                ? "No publications match your search or filters."
                : "You have not added any publications yet."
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

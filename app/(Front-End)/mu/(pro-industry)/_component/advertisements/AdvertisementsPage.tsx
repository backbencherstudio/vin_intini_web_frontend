"use client";

import GraphSkeleton from "@/components/reusable/All Skleton/GraphSkeleton";
import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable, { MobileCardFact } from "@/components/reusable/DynamicTable";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import Pagination from "@/components/reusable/Pagination";
import Search from "@/components/reusable/Search";
import {
  useGetAdvertisementDashboardQuery,
  useGetAdvertisementDataQuery,
} from "@/feature/slice/jobs/advertisementSlice";
import {
  AdvertisementIcon,
  LikeIcon,
  OpenEyeIcon,
} from "@/public/svgIcons/Icons";
import { CalendarDays, FileText } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  usePauseBoostingCampaignMutation,
  useResumeBoostingCampaignMutation,
} from "@/feature/slice/jobs/boostingSlice";
import AdvertismentStatusUpdate from "./AdvertismentStatusUpdate";
import CampaignInsightsSheet from "./CampaignInsightsSheet";
import ProductOwnerViewModal from "./ProductOwnerViewModal";
import ProductAction, { isProductBoosted, ProductBoostCell } from "./ProductAction";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";

export default function AdvertisementsPage() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams?.get("search") || "";
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  // Matches the Promotion column: boosted now, or not (the API's boost_status).
  const [promotionFilter, setPromotionFilter] = useState<string>("all");
  // Product type: the second part of each row's meta line (the API's industry_type).
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [previewProductId, setPreviewProductId] = useState<
    number | string | null
  >(null);
  const [insightsId, setInsightsId] = useState<number | null>(null);
  const [campaignBusyId, setCampaignBusyId] = useState<number | null>(null);
  const [pauseCampaign] = usePauseBoostingCampaignMutation();
  const [resumeCampaign] = useResumeBoostingCampaignMutation();

  const runCampaignAction = async (campaignId: number, action: "pause" | "resume") => {
    setCampaignBusyId(campaignId);
    try {
      const res =
        action === "pause"
          ? await pauseCampaign(campaignId).unwrap()
          : await resumeCampaign(campaignId).unwrap();
      toast.success(res?.message || (action === "pause" ? "Campaign paused." : "Campaign resumed."));
    } catch (err: any) {
      toast.error(err?.data?.message || `Failed to ${action} the campaign.`);
    } finally {
      setCampaignBusyId(null);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, networkFilter, promotionFilter, typeFilter]);

  const { data: dashboardResponse, isLoading: isDashboardLoading } =
    useGetAdvertisementDashboardQuery({});

  const { data: listingResponse, isLoading: isListingLoading } =
    useGetAdvertisementDataQuery({
      page,
      per_page: pageSize,
      ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(networkFilter !== "all" ? { network_type: networkFilter } : {}),
      ...(promotionFilter !== "all" ? { boost_status: promotionFilter } : {}),
      ...(typeFilter !== "all" ? { industry_type: typeFilter } : {}),
    });

  const dashboardData = dashboardResponse?.data;
  const advertisements = listingResponse?.data || [];
  const pagination = listingResponse?.pagination;
  const stateCards: CommonStateCardProps[] = [
    {
      title: "All Products",
      total: dashboardData?.total_products ?? 0,
      icon: AdvertisementIcon,
      iconBg: "bg-[#E6F8F6]",
      iconColor: "text-primaryColor",
    },
    {
      title: "Active Products",
      total: dashboardData?.total_active_products ?? 0,
      icon: FileText,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      title: "Total Views",
      total: dashboardData?.total_views ?? 0,
      icon: OpenEyeIcon,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
    },
    {
      title: "Total Likes",
      total: dashboardData?.total_likes ?? 0,
      icon: LikeIcon,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
    },
  ];

  // After the Industry Pro plan ends the products stay live; they can be viewed or deleted, not boosted or edited.
  // Until the profile has loaded nothing is unlocked, so a lapsed plan never flashes working buttons.
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const canManage =
    Boolean(userProfileData?.user?.role?.toLowerCase()?.includes("admin")) ||
    userProfileData?.subscription?.plan_type === "industry";

  const listPage = pagination?.current_page || page;
  const listPageSize = pagination?.per_page || pageSize;
  const listTotal = pagination?.total ?? advertisements.length;
  const listFrom = listTotal === 0 ? 0 : (listPage - 1) * listPageSize + 1;
  const listTo = (listPage - 1) * listPageSize + advertisements.length;
  const hasFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== "all" ||
    networkFilter !== "all" ||
    promotionFilter !== "all" ||
    typeFilter !== "all";

  const noDataMessage = isListingLoading
    ? "Loading products..."
    : hasFilters
      ? "No products match your search or filters."
      : "You have not listed any products yet.";

  // The product's picture, name, meta line and ID: the table's Product cell and the top of a phone card.
  const productCell = (row: any) => {
    const isBoosted = isProductBoosted(row);
    const network = String(row.network_type || "").toLowerCase();
    // Shared psychotropics show "Psychology & Neuroscience" (network_label from the API).
    const networkLabel = row.network_label || (network ? productLabel(network) : null);
    const industry = String(row.industry_type || "").toLowerCase();
    const subCategory = row.category_name || row.section_name || null;

    return (
      <div className="flex items-center gap-3 py-3 px-2 max-w-[340px]">
        <div
          className={`w-12 h-12 rounded-xl border overflow-hidden shrink-0 flex items-center justify-center ${
            isBoosted
              ? "border-purple-200 ring-2 ring-purple-100 bg-purple-50/40"
              : "border-borderColor/70 bg-slate-50"
          }`}
        >
          {row.image_url ? (
            <Image
              src={row.image_url}
              alt={row.product_name || "Product"}
              width={48}
              height={48}
              // Wide or tall photos are cropped to a square: fetch enough pixels so the crop stays sharp.
              sizes="256px"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-sm font-bold text-primaryColor">
              {(row.product_name || "P").charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setPreviewProductId(row.id)}
            title={row.product_name}
            className="block max-w-full truncate text-left text-sm font-semibold text-headerColor hover:text-primaryColor transition-colors cursor-pointer"
          >
            {row.product_name}
          </button>
          {/* Quiet grey meta lines: the table's colour is kept for status and promotion */}
          <p className="mt-0.5 truncate text-xs text-descriptionColor" title={[networkLabel, productLabel(industry), subCategory].filter(Boolean).join(" · ")}>
            {[networkLabel, industry && productLabel(industry), subCategory]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {row.product_id && (
            <p className="mt-0.5 text-[11px] text-grayColor1 tabular-nums">ID {row.product_id}</p>
          )}
          {row.status === "rejected" && row.rejection_reason && (
            <p
              title={row.rejection_reason}
              className="mt-1.5 line-clamp-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700"
            >
              Reason: {row.rejection_reason}
            </p>
          )}
        </div>
      </div>
    );
  };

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
      label: "Product",
      accessor: "product_name",
      position: "justify-start",
      width: "320px",
      formatter: (_: any, row: any) => productCell(row),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "130px",
      formatter: (_: string, row: any) => <AdvertismentStatusUpdate row={row} />,
    },
    {
      label: "Promotion",
      accessor: "is_boosted",
      position: "justify-center",
      width: "150px",
      formatter: (_: any, row: any) => (
        <ProductBoostCell row={row} canManage={canManage} onInsights={setInsightsId} />
      ),
    },
    {
      label: "Views",
      accessor: "views_count",
      position: "justify-center",
      width: "100px",
      formatter: (value: any, row: any) => {
        const views = Number(value ?? 0);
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
      formatter: (value: any) => (
        <div className="flex items-center justify-center gap-1.5 px-2 text-sm font-semibold text-headerColor tabular-nums whitespace-nowrap">
          <LikeIcon className="w-3.5 h-3.5 text-descriptionColor shrink-0" />
          <span>{Number(value ?? 0).toLocaleString()}</span>
        </div>
      ),
    },
    {
      label: "Listed",
      accessor: "created_at",
      position: "justify-center",
      width: "115px",
      formatter: (value: any) => {
        const date = value ? new Date(value) : null;
        if (!date || Number.isNaN(date.getTime())) {
          return <span className="block text-center text-xs text-grayColor1">—</span>;
        }
        return (
          <span
            title={date.toLocaleString()}
            className="flex items-center justify-center gap-1.5 px-2 text-xs font-medium text-descriptionColor whitespace-nowrap"
          >
            <CalendarDays className="h-3.5 w-3.5 text-grayColor1" />
            {date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        );
      },
    },
    {
      label: "\u00a0",
      accessor: "actions",
      position: "justify-center",
      width: "56px",
      formatter: (_: any, row: any) => (
        <ProductAction
          row={row}
          canManage={canManage}
          onView={setPreviewProductId}
          onInsights={setInsightsId}
        />
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      {/* Top Stat Cards */}
      {isDashboardLoading ? (
        <div className="space-y-4">
          <StateCardSkleton />
          <GraphSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {stateCards.map((card) => (
            <CommonStateCard key={card.title} {...card} />
          ))}
        </div>
      )}

      {/* Unified Product Listings Panel */}
      <div className="bg-white rounded-2xl border border-borderColor/80 shadow-xs overflow-hidden">
        {/* Panel Header Toolbar */}
        <div className="px-5 py-4 border-b border-borderColor/70 flex flex-col gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-headerColor">
              Your Product Listings
            </h2>
            <p className="mt-0.5 text-xs text-grayColor1 tabular-nums">
              {listTotal === 0 ? (
                "No products to show"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-descriptionColor">
                    {listFrom}–{listTo}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-descriptionColor">{listTotal}</span>{" "}
                  products
                </>
              )}
            </p>
          </div>

          {/* Under the title: one row on a wide screen (search a little wider); on a smaller laptop the
              search gets its own line above the 4 filters; 2 columns on a tablet, stacked on a phone. */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]">
            <div className="w-full sm:col-span-2 lg:col-span-4 xl:col-span-1">
              <Search placeHolder="Search products..." className="w-full h-9.5" />
            </div>

            <div className="w-full">
              <SelecteInputField
                value={networkFilter}
                onChange={(val) => setNetworkFilter(val)}
                options={[
                  { value: "all", label: "All Networks" },
                  { value: "psychology", label: "Psychology" },
                  { value: "neuroscience", label: "Neuroscience" },
                ]}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
                lockScroll={false}
              />
            </div>

            <div className="w-full">
              <SelecteInputField
                value={typeFilter}
                onChange={(val) => setTypeFilter(val)}
                options={[
                  { value: "all", label: "All Types" },
                  { value: "biotechnology", label: "Biotechnology" },
                  { value: "psychotropics", label: "Psychotropics" },
                ]}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
                lockScroll={false}
              />
            </div>

            <div className="w-full">
              <SelecteInputField
                value={promotionFilter}
                onChange={(val) => setPromotionFilter(val)}
                options={[
                  { value: "all", label: "All Promotion" },
                  { value: "active", label: "Boosted" },
                  { value: "not_boosted", label: "Not boosted" },
                ]}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
                lockScroll={false}
              />
            </div>

            <div className="w-full">
              <SelecteInputField
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={[
                  { value: "all", label: "All Status" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                  { value: "draft", label: "Draft" },
                  { value: "rejected", label: "Rejected" },
                ]}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
                lockScroll={false}
              />
            </div>
          </div>
        </div>

        <DynamicTable
          mobileCard={{
            primary: "product_name",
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
                  {row.created_at && !Number.isNaN(new Date(row.created_at).getTime()) && (
                    <MobileCardFact
                      icon={<CalendarDays />}
                      label={new Date(row.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    />
                  )}
                </>
              );
            },
          }}
          columns={columns}
          data={advertisements}
          tableMinWidth="980px"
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
          noDataMessage={noDataMessage}
        />

        {/* Panel Footer Pagination */}
        {pagination && pagination.total > 0 && (
          <div className="px-5 py-3.5 border-t border-borderColor/60 bg-[#FAFBFD]">
            <Pagination
              page={pagination.current_page || page}
              pageSize={pagination.per_page || pageSize}
              total={pagination.total}
              totalPages={pagination.last_page}
              onPageChange={setPage}
              showPageSize
              onPageSizeChange={(newPageSize) => {
                setPageSize(newPageSize);
                setPage(1);
              }}
              pageSizeOptions={[10, 15, 20, 30]}
            />
          </div>
        )}
      </div>

      <ProductOwnerViewModal
        key={previewProductId ?? "closed"}
        productId={previewProductId}
        onClose={() => setPreviewProductId(null)}
        canManage={canManage}
        onOpenInsights={(campaignId) => {
          setPreviewProductId(null);
          setInsightsId(campaignId);
        }}
      />
      <CampaignInsightsSheet
        key={insightsId ?? "none"}
        campaignId={insightsId}
        onClose={() => setInsightsId(null)}
        onAction={runCampaignAction}
        busyId={campaignBusyId}
      />
    </div>
  );
}

/** "psychotropics" → "Psychotropics", "biotechnology" → "Biotechnology". */
function productLabel(value: string) {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

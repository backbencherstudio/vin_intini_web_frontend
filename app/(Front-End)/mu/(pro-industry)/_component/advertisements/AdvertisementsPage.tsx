"use client";

import GraphSkeleton from "@/components/reusable/All Skleton/GraphSkeleton";
import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable from "@/components/reusable/DynamicTable";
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
import { FileText, Zap } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import AdvertismentStatusUpdate from "./AdvertismentStatusUpdate";
import AdvertismentViewModal from "./AdvertismentViewModal";
import ProductAction from "./ProductAction";

export default function AdvertisementsPage() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams?.get("search") || "";
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  const [previewProductId, setPreviewProductId] = useState<
    number | string | null
  >(null);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, networkFilter]);

  const { data: dashboardResponse, isLoading: isDashboardLoading } =
    useGetAdvertisementDashboardQuery({});

  const {
    data: listingResponse,
    isLoading: isListingLoading,
    refetch,
  } = useGetAdvertisementDataQuery({
    page,
    per_page: pageSize,
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(networkFilter !== "all" ? { network_type: networkFilter } : {}),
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

  // Table Columns Definition matching unified dashboard system
  const columns = [
    {
      label: "#",
      accessor: "no",
      position: "justify-center",
      width: "52px",
      formatter: (_: any, __: any, index: number) => (
        <span className="text-xs font-medium text-descriptionColor tabular-nums text-center block">
          {(page - 1) * pageSize + index + 1}
        </span>
      ),
    },
    {
      label: "Products",
      accessor: "product_name",
      position: "justify-start",
      width: "280px",
      formatter: (_: any, row: any) => {
        const isBoosted = Boolean(
          row.is_boosted || (row.boost_days_left && row.boost_days_left > 0),
        );
        const boostText =
          row.boost_remaining_text ||
          (row.boost_days_left ? `${row.boost_days_left} days left` : null);
        const networkRaw = String(row.network_type || "psychology");
        const isPsychology = networkRaw.toLowerCase() === "psychology";
        const industryRaw = String(row.industry_type || "biotechnology");
        const industryLower = industryRaw.toLowerCase();
        const isBiotech =
          industryLower === "biotechnology" || industryLower === "biotech";
        const industryLabel = isBiotech ? "Biotech" : industryRaw;
        const subCategory = row.category_name || row.section_name || null;

        return (
          <div className="flex items-center gap-3 py-2.5 px-2 max-w-[300px] sm:max-w-[340px]">
            <div
              className={`w-12 h-11 rounded-xl border overflow-hidden shrink-0 flex items-center justify-center ${
                isBoosted
                  ? "border-purple-200 ring-1 ring-purple-100 bg-purple-50/40"
                  : "border-borderColor/70 bg-slate-50"
              }`}
            >
              {row.image_url || row.image ? (
                <Image
                  src={row.image_url || row.image}
                  alt={row.product_name || "Product"}
                  width={48}
                  height={44}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm font-bold text-primaryColor">
                  {(row.product_name || "P").charAt(0)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setPreviewProductId(row.id)}
                  title={row.product_name}
                  className="text-left text-sm font-semibold text-headerColor hover:text-primaryColor transition-colors truncate max-w-[165px] sm:max-w-[205px] cursor-pointer"
                >
                  {row.product_name}
                </button>
                {isBoosted && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap shrink-0">
                    <Zap className="w-3 h-3 fill-purple-600 text-purple-600" />
                    <span>{boostText ? `Boosted • ${boostText}` : "Boosted"}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span
                  className={`inline-flex items-center font-semibold px-2 py-0.5 rounded-full capitalize whitespace-nowrap ${
                    isPsychology
                      ? "bg-orengeColor/10 text-orengeColor"
                      : "bg-blueColor/10 text-blueColor"
                  }`}
                >
                  {networkRaw}
                </span>
                <span className="inline-flex items-center font-medium px-2 py-0.5 rounded-full capitalize whitespace-nowrap bg-slate-100 text-slate-700">
                  {industryLabel}
                </span>
                {subCategory && (
                  <span className="text-descriptionColor truncate max-w-[160px]">
                    • {subCategory}
                  </span>
                )}
              </div>
              {row.status === "rejected" && row.rejection_reason && (
                <p
                  title={row.rejection_reason}
                  className="mt-1 line-clamp-1 rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700 border border-red-200"
                >
                  Reason: {row.rejection_reason}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "130px",
      formatter: (_: string, row: any) => (
        <AdvertismentStatusUpdate row={row} />
      ),
    },
    {
      label: "Views",
      accessor: "views_count",
      position: "justify-center",
      width: "95px",
      formatter: (value: any, row: any) => {
        const isBoosted = Boolean(row.is_boosted || row.is_sponsored);
        return (
          <div
            className="flex flex-col items-center justify-center px-2 cursor-default"
            title={
              isBoosted
                ? `${Number(value ?? 0).toLocaleString()} total views • ${Number(row.unique_views_count ?? 0).toLocaleString()} unique • ${Number(row.impressions_count ?? 0).toLocaleString()} impressions • ${Number(row.clicks_count ?? 0).toLocaleString()} clicks`
                : `${Number(value ?? 0).toLocaleString()} total views • ${Number(row.unique_views_count ?? 0).toLocaleString()} unique`
            }
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-headerColor tabular-nums whitespace-nowrap">
              <OpenEyeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
              <span>{Number(value ?? 0).toLocaleString()}</span>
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
      label: "Action",
      accessor: "actions",
      position: "justify-end",
      width: "195px",
      formatter: (_: any, row: any) => (
        <ProductAction row={row} onSuccess={refetch} />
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
        <div className="px-5 py-4 border-b border-borderColor/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-headerColor">
              Your Product Listings
            </h2>
            <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-descriptionColor tabular-nums">
              {pagination?.total ?? advertisements.length}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="w-full sm:w-56">
              <Search placeHolder="Search products..." className="w-full h-9.5" />
            </div>

            <div className="w-full sm:w-40">
              <SelecteInputField
                value={networkFilter}
                onChange={(val) => setNetworkFilter(val)}
                options={[
                  { value: "all", label: "All Networks" },
                  { value: "psychology", label: "Psychology" },
                  { value: "neuroscience", label: "Neuroscience" },
                ]}
                className="h-9.5! text-sm font-medium rounded-lg shadow-none border border-borderColor bg-white"
              />
            </div>

            <div className="w-full sm:w-36">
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
              />
            </div>
          </div>
        </div>

        {/* Dynamic Table */}
        <DynamicTable
          columns={columns}
          data={advertisements}
          tableMinWidth="760px"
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
            isListingLoading
              ? "Loading products..."
              : "No product advertisements found."
          }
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

      {previewProductId && (
        <AdvertismentViewModal
          open={Boolean(previewProductId)}
          setOpen={(open) => {
            if (!open) setPreviewProductId(null);
          }}
          adId={previewProductId}
          is_owner={true}
        />
      )}
    </div>
  );
}

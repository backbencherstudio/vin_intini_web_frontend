"use client";

import CommonStatusDropdown from "@/components/reusable/CommonStatusDropdown";
import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable from "@/components/reusable/DynamicTable";
import SelecteInputField, {
  Option,
} from "@/components/reusable/InputFiled/SelecteInputField";
import Pagination from "@/components/reusable/Pagination";
import Search from "@/components/reusable/Search";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useGetBoostingAdvertisementCampaignQuery,
  usePauseBoostingCampaignMutation,
  useResumeBoostingCampaignMutation,
} from "@/feature/slice/jobs/boostingSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { LikeIcon, OpenEyeIcon } from "@/public/svgIcons/Icons";
import { BoostCampaignItem } from "@/types/boosting";
import dayjs from "dayjs";
import { CircleDot, Clock, FileText, Info, Loader2, Pause, Play, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

const statusOptions: Option[] = [
  { value: "all", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Expired" },
];

const typeOptions: Option[] = [
  { value: "all", label: "All Types" },
  { value: "product", label: "Product" },
  { value: "publication", label: "Publication" },
];

const networkOptions: Option[] = [
  { value: "all", label: "All Networks" },
  { value: "psychology", label: "Psychology" },
  { value: "neuroscience", label: "Neuroscience" },
];

function AddCampaignContent() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams?.get("search") || "";
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // User profile query for personalized greeting
  const { data: profileResponse } = useGetUserProfileQuery("Profile");
  const userName =
    profileResponse?.data?.name ||
    profileResponse?.data?.user?.name ||
    profileResponse?.user?.name ||
    "Vin";

  // Reset page when search or filter changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, typeFilter, networkFilter, statusFilter]);

  // Query campaigns
  const queryParams = {
    page,
    per_page: pageSize,
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    ...(typeFilter !== "all" ? { ad_type: typeFilter } : {}),
    ...(networkFilter !== "all" ? { network_type: networkFilter } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  };

  const {
    data: campaignResponse,
    isLoading,
    isFetching,
  } = useGetBoostingAdvertisementCampaignQuery(queryParams, {
    refetchOnMountOrArgChange: true,
  });

  const [pauseCampaign] = usePauseBoostingCampaignMutation();
  const [resumeCampaign] = useResumeBoostingCampaignMutation();

  const metrics = campaignResponse?.data?.metrics;
  const campaignsList: BoostCampaignItem[] =
    campaignResponse?.data?.campaigns?.data || [];
  const meta = campaignResponse?.data?.campaigns?.meta;

  // Handle Pause
  const handlePause = async (campaignId: number) => {
    setActionLoadingId(campaignId);
    try {
      const res = await pauseCampaign(campaignId).unwrap();
      toast.success(res?.message || "Campaign paused successfully.");
    } catch (err: any) {
      toast.error(
        err?.data?.message || err?.message || "Failed to pause campaign.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Resume
  const handleResume = async (campaignId: number) => {
    setActionLoadingId(campaignId);
    try {
      const res = await resumeCampaign(campaignId).unwrap();
      toast.success(res?.message || "Campaign resumed successfully.");
    } catch (err: any) {
      toast.error(
        err?.data?.message || err?.message || "Failed to resume campaign.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const stateCards: CommonStateCardProps[] = [
    {
      title: "Active Ads",
      total: metrics?.active_campaigns ?? 0,
      badgeText: (metrics?.active_campaigns ?? 0) > 0 ? "Running" : "None",
      isPositive: true,
      growthText:
        (metrics?.paused_campaigns ?? 0) > 0
          ? `${metrics?.paused_campaigns} paused`
          : "",
      icon: CircleDot,
    },
    {
      title: "Expired Ads",
      total: metrics?.completed_campaigns ?? 0,
      growthPercentage: metrics?.completed_growth?.percentage ?? 0,
      badgeText: metrics?.completed_growth?.badge ?? "+0%",
      isPositive: metrics?.completed_growth?.is_positive ?? true,
      growthText: "From last month",
      icon: Clock,
    },
    {
      title: "Total Impressions",
      total: metrics?.total_impressions ?? 0,
      growthPercentage: metrics?.impressions_growth?.percentage ?? 0,
      badgeText: metrics?.impressions_growth?.badge ?? "+0%",
      isPositive: metrics?.impressions_growth?.is_positive ?? true,
      growthText: "From last month",
      icon: OpenEyeIcon,
    },
    {
      title: "Total Clicks",
      total: metrics?.total_clicks ?? 0,
      growthPercentage: metrics?.clicks_growth?.percentage ?? 0,
      badgeText: metrics?.clicks_growth?.badge ?? "+0%",
      isPositive: metrics?.clicks_growth?.is_positive ?? true,
      growthText: "From last month",
      icon: LikeIcon,
    },
  ];

  // DynamicTable Columns Definition
  const columns = [
    {
      label: "No.",
      accessor: "no",
      position: "justify-center",
      width: "40px",
      formatter: (_: any, __: any, index: number) => {
        const rowNumber = (page - 1) * pageSize + index + 1;
        return (
          <span className="text-xs font-semibold text-slate-500 block text-center px-2 py-3.5">
            {rowNumber}
          </span>
        );
      },
    },
    {
      label: "Item",
      accessor: "product_name",
      position: "justify-start",
      width: "260px",
      formatter: (_: any, item: BoostCampaignItem) => {
        const isItemActive =
          item.is_active ||
          item.status === "active" ||
          item.status === "paused";
        const isPublication =
          item.ad_type === "publication" ||
          item.boostable_type?.includes("Publication");
        const displayName =
          item.boostable?.product_name ||
          item.boostable?.title ||
          "Item";
        const imageUrl = item.boostable?.image_url;
        const rawNetwork = (
          item.boostable?.network_type ||
          item.network_type ||
          ""
        ).toLowerCase();
        const isNeuro = rawNetwork === "neuroscience";
        const isPsych = rawNetwork === "psychology";

        return (
          <div className="flex items-center gap-3 py-3.5 px-2 max-w-[260px]">
            {/* Image / Icon */}
            <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-borderColor bg-slate-100 shrink-0 flex items-center justify-center">
              {imageUrl && !imageUrl.toLowerCase().endsWith(".pdf") ? (
                <Image
                  src={imageUrl}
                  alt={displayName}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              ) : isPublication ? (
                <FileText className="w-5 h-5 text-primaryColor" />
              ) : (
                <span className="text-sm font-bold text-primaryColor">
                  {displayName.charAt(0)}
                </span>
              )}
            </div>

            {/* Info */}
            <div className="text-start min-w-0 flex-1">
              <h4
                className="text-sm font-semibold text-headerColor truncate max-w-[175px]"
                title={displayName}
              >
                {displayName}
              </h4>

              {/* Type / Network / Active Boost indicators */}
              <div className="flex flex-wrap items-center gap-1 mt-1">
                <span
                  className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                    isPublication
                      ? "text-sky-700 bg-sky-50 border-sky-200/80"
                      : "text-teal-700 bg-teal-50 border-teal-200/80"
                  }`}
                >
                  {isPublication ? "Publication" : "Product"}
                </span>

                {(isNeuro || isPsych) && (
                  <span
                    className={`inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border capitalize ${
                      isNeuro
                        ? "text-violet-700 bg-violet-50 border-violet-200/80"
                        : "text-rose-700 bg-rose-50 border-rose-200/80"
                    }`}
                  >
                    {rawNetwork}
                  </span>
                )}

                {isItemActive && (
                  <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F5F3FF] border border-[#DDD6FE] text-LiteBlueColor">
                    <Zap className="w-2.5 h-2.5 fill-LiteBlueColor" />
                    <span>{item.boost_remaining_text}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      label: "Price",
      accessor: "amount_paid",
      position: "justify-start",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="py-3.5 px-2 whitespace-nowrap">
          <span className="text-xs text-descriptionColor block leading-tight">
            {item.duration_days} days
          </span>
          <span className="text-sm font-bold text-headerColor block mt-0.5">
            {item.amount_paid_formatted ||
              `$${Number(item.amount_paid || 0).toFixed(2)}`}
          </span>
        </div>
      ),
    },
    {
      label: "Start Date",
      accessor: "starts_at",
      position: "justify-start",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="text-xs sm:text-sm text-headerColor font-medium whitespace-nowrap px-2 py-3.5 block">
          {item.starts_at_formatted ||
            (item.starts_at && dayjs(item.starts_at).format("MMM DD, YYYY")) ||
            "—"}
        </div>
      ),
    },
    {
      label: "End Date",
      accessor: "ends_at",
      position: "justify-start",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="text-xs sm:text-sm text-headerColor font-medium whitespace-nowrap px-2 py-3.5 block">
          {item.ends_at_formatted ||
            (item.ends_at && dayjs(item.ends_at).format("MMM DD, YYYY")) ||
            "—"}
        </div>
      ),
    },
    {
      label: "Impressions",
      accessor: "total_impressions",
      position: "justify-center",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="text-xs text-center sm:text-sm text-headerColor font-medium whitespace-nowrap px-2 py-3.5 block tabular-nums">
          {Number(item.total_impressions || 0).toLocaleString()}
        </div>
      ),
    },
    {
      label: "Clicks",
      accessor: "total_clicks",
      position: "justify-center",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="text-xs text-center sm:text-sm text-headerColor font-medium whitespace-nowrap px-2 py-3.5 block tabular-nums">
          {Number(item.total_clicks || 0).toLocaleString()}
        </div>
      ),
    },
    {
      label: (
        <span className="inline-flex items-center gap-1">
          <span>CTR</span>
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="What is CTR?"
                  className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-primaryColor focus-visible:outline-none focus-visible:text-primaryColor transition-colors cursor-help"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                sideOffset={6}
                className="max-w-64 rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white shadow-lg normal-case text-left"
              >
                <p className="font-semibold mb-0.5">Click-Through Rate (CTR)</p>
                <p className="text-slate-200 font-normal">
                  Percentage of ad impressions that resulted in a click: (Clicks ÷ Impressions) × 100.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </span>
      ),
      accessor: "ctr",
      position: "justify-center",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="text-xs text-center sm:text-sm text-headerColor font-medium whitespace-nowrap px-2 py-3.5 block tabular-nums">
          {item.ctr_formatted || `${item.ctr || 0}%`}
        </div>
      ),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      formatter: (_: any, item: BoostCampaignItem) => {
        const isItemActive = item.is_active || item.status === "active";
        const isItemPaused = item.is_paused || item.status === "paused";
        const statusVal = isItemActive
          ? "active"
          : isItemPaused
            ? "paused"
            : item.status || "draft";

        return (
          <div className="py-3.5 px-2 text-center whitespace-nowrap flex justify-center">
            <CommonStatusDropdown value={statusVal} readOnly />
          </div>
        );
      },
    },
    {
      label: "Action",
      accessor: "actions",
      position: "justify-end",
      formatter: (_: any, item: BoostCampaignItem) => {
        const isItemActive =
          item.is_active ||
          item.status === "active" ||
          item.status === "paused";
        const isItemPaused = item.is_paused || item.status === "paused";

        return (
          <div className="inline-flex items-center justify-end gap-2 py-3.5 px-2 pr-2 whitespace-nowrap w-full">
            {/* 1. Boosted Status Pill or Boost Again Link */}
            {isItemActive ? (
              <span className="px-2.5 py-1.5 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold inline-flex items-center gap-1 select-none whitespace-nowrap">
                <Zap className="w-3.5 h-3.5 fill-purple-600 text-purple-600" />
                <span>Boosted</span>
              </span>
            ) : (
              <Link
                href={
                  item.ad_type === "publication" || item.boostable_type?.includes("Publication")
                    ? `/mu/publications/${item.boostable_id}/boosting-plan`
                    : `/mu/products/${item.boostable_id}/boosting-plan`
                }
                className="px-2.5 py-1.5 rounded-lg border border-LiteBlueColor/80 bg-white text-LiteBlueColor hover:bg-[#F5F3FF] text-xs font-semibold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 fill-LiteBlueColor" />
                <span>Boost Now</span>
              </Link>
            )}

            {/* 2. Pause / Resume Button */}
            {item.status === "active" ? (
              <button
                type="button"
                disabled={actionLoadingId === item.id}
                onClick={() => handlePause(item.id)}
                className="w-8 h-8 rounded-lg border border-borderColor bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer disabled:opacity-50 shrink-0"
                title="Pause Campaign"
              >
                {actionLoadingId === item.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-600" />
                ) : (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                )}
              </button>
            ) : isItemPaused ? (
              <button
                type="button"
                disabled={actionLoadingId === item.id}
                onClick={() => handleResume(item.id)}
                className="w-8 h-8 rounded-lg border border-ratingColor/60 bg-amber-50 hover:bg-amber-100 text-ratingColor flex items-center justify-center transition cursor-pointer disabled:opacity-50 shrink-0"
                title="Resume Campaign"
              >
                {actionLoadingId === item.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-ratingColor" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 text-slate-300 flex items-center justify-center cursor-not-allowed shrink-0"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 w-full">
      {/* 1. Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-borderColor pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor">
            Advertisement Management Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-descriptionColor mt-1">
            Welcome back, {userName}! Here&apos;s what&apos;s happening on Mind
            Unite today.
          </p>
        </div>
      </div>

      {/* 2. Top Summary Metric Cards */}
      {isLoading ? (
        <StateCardSkleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stateCards.map((card) => (
            <CommonStateCard key={card.title} {...card} />
          ))}
        </div>
      )}

      {/* 3. Section Title & Search + Type/Network/Status Filters */}
      <div className="space-y-4 pt-2">
        <h2 className="text-lg sm:text-xl font-bold text-headerColor">
          Your Advertisement Listings
        </h2>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Left: Search input */}
          <div className="w-full lg:w-72 xl:w-80">
            <Search placeHolder="Search product or publication..." />
          </div>

          {/* Right: Type, Network & Status filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-2.5">
            <div className="w-full lg:w-36">
              <SelecteInputField
                value={typeFilter}
                onChange={(val) => setTypeFilter(val)}
                options={typeOptions}
                placeholder="All Types"
                className="w-full"
              />
            </div>

            <div className="w-full lg:w-40">
              <SelecteInputField
                value={networkFilter}
                onChange={(val) => setNetworkFilter(val)}
                options={networkOptions}
                placeholder="All Networks"
                className="w-full"
              />
            </div>

            <div className="w-full lg:w-36">
              <SelecteInputField
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={statusOptions}
                placeholder="All Status"
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Table of Campaigns */}
      <div className="border border-borderColor rounded-xl overflow-hidden bg-white shadow-2xs">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-descriptionColor">
            <Loader2 className="w-6 h-6 animate-spin text-primaryColor" />
            <span className="text-sm font-medium">Loading campaigns...</span>
          </div>
        ) : (
          <DynamicTable
            columns={columns}
            data={campaignsList}
            tableMinWidth="960px"
            header={{
              bg: "#F9FAFB",
              padding: "12px 16px",
              text: "#4B5563",
              fontWeight: "600",
              fontSize: "13px",
            }}
            rowStyle={{
              hover: true,
              hoverbg: "hover:bg-slate-50/70",
              border:
                "border-b last:border-b-0 border-x-0 border-borderColor/60",
            }}
            noDataMessage={
              searchQuery
                ? `No campaigns match "${searchQuery}".`
                : "No advertisement campaigns found."
            }
          />
        )}
      </div>

      {/* 5. Pagination */}
      {meta && meta.total > 0 && (
        <div className="pt-2">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={meta.total}
            totalPages={meta.last_page}
            onPageChange={(p) => setPage(p)}
            showPageSize={true}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setPage(1);
            }}
            pageSizeOptions={[10, 15, 20, 30]}
          />
        </div>
      )}
    </div>
  );
}

export default function AddCampainPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-descriptionColor flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primaryColor" />
          <span>Loading advertisement management dashboard...</span>
        </div>
      }
    >
      <AddCampaignContent />
    </Suspense>
  );
}

"use client";

import CommonStatusDropdown from "@/components/reusable/CommonStatusDropdown";
import StateCardSkleton from "@/components/reusable/All Skleton/StateCardSkleton";
import CommonStateCard, {
  CommonStateCardProps,
} from "@/components/reusable/CommonStateCard";
import DynamicTable, { MobileCardFact } from "@/components/reusable/DynamicTable";
import SelecteInputField, {
  Option,
} from "@/components/reusable/InputFiled/SelecteInputField";
import Pagination from "@/components/reusable/Pagination";
import Search from "@/components/reusable/Search";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { OpenEyeIcon } from "@/public/svgIcons/Icons";
import { BoostCampaignItem } from "@/types/boosting";
import dayjs from "dayjs";
import {
  CircleDot,
  BarChart3,
  ChevronRight,
  FileText,
  Info,
  Loader2,
  MoreVertical,
  MousePointerClick,
  Pause,
  Play,
  Wallet,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";
import CampaignInsightsSheet from "./CampaignInsightsSheet";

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

/** Labels of the read-only status pill; "scheduled" is an active boost queued behind a running one. */
const CAMPAIGN_STATUS_LABELS = [
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
];

const isPublicationCampaign = (item: BoostCampaignItem) =>
  item.ad_type === "publication" || Boolean(item.boostable_type?.includes("Publication"));

function campaignState(item: BoostCampaignItem): string {
  if (item.is_paused || item.status === "paused") return "paused";
  if (item.is_active || item.status === "active") {
    return item.starts_at && dayjs(item.starts_at).isAfter(dayjs()) ? "scheduled" : "active";
  }
  return item.status || "completed";
}

const shortDate = (value?: string | null) => (value ? dayjs(value).format("MMM D") : "—");
const longDate = (value?: string | null) => (value ? dayjs(value).format("MMM D, YYYY") : "—");

const menuItemClass =
  "flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-sm text-descriptionColor";

function AddCampaignContent() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams?.get("search") || "";
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [insightsId, setInsightsId] = useState<number | null>(null);

  // The signed-in member's own first name for the greeting (never a placeholder name).
  const { data: profileResponse } = useGetUserProfileQuery("user");
  const firstName = String(
    profileResponse?.user?.first_name || profileResponse?.user?.name || "",
  )
    .trim()
    .split(/\s+/)[0];

  useEffect(() => {
    setPage(1);
  }, [searchQuery, typeFilter, networkFilter, statusFilter]);

  const queryParams = {
    page,
    per_page: pageSize,
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    ...(typeFilter !== "all" ? { ad_type: typeFilter } : {}),
    ...(networkFilter !== "all" ? { network_type: networkFilter } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  };

  const { data: campaignResponse, isLoading } = useGetBoostingAdvertisementCampaignQuery(
    queryParams,
    { refetchOnMountOrArgChange: true },
  );

  const [pauseCampaign] = usePauseBoostingCampaignMutation();
  const [resumeCampaign] = useResumeBoostingCampaignMutation();

  const metrics = campaignResponse?.data?.metrics;
  const campaignsList: BoostCampaignItem[] = campaignResponse?.data?.campaigns?.data || [];
  const meta = campaignResponse?.data?.campaigns?.meta;

  const listPage = meta?.current_page || page;
  const listPageSize = meta?.per_page || pageSize;
  const listTotal = meta?.total ?? campaignsList.length;
  const listFrom = listTotal === 0 ? 0 : (listPage - 1) * listPageSize + 1;
  const listTo = (listPage - 1) * listPageSize + campaignsList.length;
  const hasFilters =
    Boolean(searchQuery.trim()) ||
    typeFilter !== "all" ||
    networkFilter !== "all" ||
    statusFilter !== "all";

  const runAction = async (campaignId: number, action: "pause" | "resume") => {
    setActionLoadingId(campaignId);
    try {
      const res =
        action === "pause"
          ? await pauseCampaign(campaignId).unwrap()
          : await resumeCampaign(campaignId).unwrap();
      toast.success(
        res?.message || (action === "pause" ? "Campaign paused." : "Campaign resumed."),
      );
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          `Failed to ${action} the campaign.`,
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const pausedCount = metrics?.paused_campaigns ?? 0;
  const expiredCount = metrics?.completed_campaigns ?? 0;
  const stateCards: CommonStateCardProps[] = [
    {
      title: "Active Ads",
      total: metrics?.active_campaigns ?? 0,
      note: `${pausedCount} paused · ${expiredCount} expired`,
      icon: CircleDot,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      title: "Total Impressions",
      total: metrics?.total_impressions ?? 0,
      badgeText: metrics?.impressions_growth?.badge ?? "+0%",
      isPositive: metrics?.impressions_growth?.is_positive ?? true,
      growthText: "From last month",
      icon: OpenEyeIcon,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
    },
    {
      title: "Total Clicks",
      total: metrics?.total_clicks ?? 0,
      badgeText: metrics?.clicks_growth?.badge ?? "+0%",
      isPositive: metrics?.clicks_growth?.is_positive ?? true,
      growthText: "From last month",
      icon: MousePointerClick,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
    },
    {
      title: "Total Spend",
      total:
        metrics?.total_spend_formatted ??
        `$${Number(metrics?.total_spend ?? 0).toFixed(2)}`,
      note: `${Number(metrics?.average_ctr ?? 0).toFixed(2)}% average click-through rate`,
      icon: Wallet,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
    },
  ];

  const columns = [
    {
      label: "#",
      accessor: "no",
      position: "justify-center",
      width: "48px",
      formatter: (_: any, __: any, index: number) => (
        <span className="block text-center text-xs font-medium text-descriptionColor tabular-nums">
          {(listPage - 1) * listPageSize + index + 1}
        </span>
      ),
    },
    {
      label: "Ad",
      accessor: "product_name",
      position: "justify-start",
      width: "260px",
      formatter: (_: any, item: BoostCampaignItem) => {
        const isPublication = isPublicationCampaign(item);
        const displayName =
          item.boostable?.product_name || item.boostable?.title || "Deleted item";
        const itemCode = isPublication
          ? item.boostable?.publication_id
          : item.boostable?.product_id;
        const imageUrl = item.boostable?.image_url;
        const hasImage = Boolean(imageUrl) && !imageUrl.toLowerCase().endsWith(".pdf");
        const network = item.boostable?.network_label || String(item.boostable?.network_type || item.network_type || "").toLowerCase();

        return (
          <div className="flex max-w-[260px] items-center gap-3 px-2 py-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-borderColor/70 bg-slate-50">
              {hasImage ? (
                <Image
                  src={imageUrl}
                  alt={displayName}
                  width={48}
                  height={48}
                  // Wide or tall photos are cropped to a square: fetch enough pixels so the crop stays sharp.
                  sizes="256px"
                  className="h-full w-full object-cover"
                />
              ) : isPublication ? (
                <FileText className="h-5 w-5 text-primaryColor" />
              ) : (
                <span className="text-sm font-bold text-primaryColor">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              {item.boostable ? (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setInsightsId(item.id);
                  }}
                  title={`${displayName} — see campaign insights`}
                  className="block max-w-full cursor-pointer truncate text-left text-sm font-semibold text-headerColor transition-colors hover:text-primaryColor"
                >
                  {displayName}
                </button>
              ) : (
                <span className="block truncate text-sm font-semibold text-grayColor1">
                  {displayName}
                </span>
              )}
              {/* Quiet grey meta lines: the table's colour is kept for status and progress */}
              <p className="mt-0.5 truncate text-xs text-descriptionColor">
                {isPublication ? "Publication" : "Product"}
                {network && <span className="capitalize"> · {network}</span>}
              </p>
              {itemCode && (
                <p className="mt-0.5 text-[11px] text-grayColor1 tabular-nums">ID {itemCode}</p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      label: "Plan",
      accessor: "amount_paid",
      position: "justify-start",
      width: "120px",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="px-2 py-3 whitespace-nowrap">
          <span className="block text-sm font-semibold text-headerColor">
            {item.amount_paid_formatted || `$${Number(item.amount_paid || 0).toFixed(2)}`}
          </span>
          <span className="mt-0.5 block text-[11px] text-grayColor1">
            {item.boost_package?.name ? `${item.boost_package.name} · ` : ""}
            {item.duration_days} {item.duration_days === 1 ? "day" : "days"}
          </span>
        </div>
      ),
    },
    {
      label: "Schedule",
      accessor: "starts_at",
      position: "justify-start",
      width: "170px",
      formatter: (_: any, item: BoostCampaignItem) => {
        const state = campaignState(item);
        const progress = Math.max(0, Math.min(100, Number(item.progress_percentage ?? 0)));
        const sameYear =
          item.starts_at && item.ends_at && dayjs(item.starts_at).year() === dayjs(item.ends_at).year();
        const range = sameYear
          ? `${shortDate(item.starts_at)} – ${longDate(item.ends_at)}`
          : `${longDate(item.starts_at)} – ${longDate(item.ends_at)}`;
        const detail =
          state === "scheduled"
            ? `Starts ${longDate(item.starts_at)}`
            : state === "paused"
              ? item.freeze_days_remaining != null
                ? `Paused · resume within ${item.freeze_days_remaining} ${item.freeze_days_remaining === 1 ? "day" : "days"}`
                : "Paused"
              : state === "active"
                ? item.boost_remaining_text || ""
                : `Ended ${longDate(item.ends_at)}`;
        const barColor =
          state === "active"
            ? "bg-purple-500"
            : state === "paused"
              ? "bg-amber-400"
              : "bg-slate-300";

        return (
          <div className="w-[170px] max-w-[170px] px-2 py-3" title={range}>
            <span className="block truncate text-xs font-medium text-headerColor">
              {range}
            </span>
            <div className="mt-1.5 h-1.5 w-full max-w-36 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${progress}%` }} />
            </div>
            {detail && (
              <span className="mt-1 block truncate text-[11px] text-grayColor1" title={detail}>
                {detail}
              </span>
            )}
          </div>
        );
      },
    },
    {
      label: "Impressions",
      accessor: "total_impressions",
      position: "justify-center",
      width: "95px",
      formatter: (_: any, item: BoostCampaignItem) => (
        <span className="block px-2 text-center text-sm font-semibold text-headerColor tabular-nums">
          {Number(item.total_impressions || 0).toLocaleString()}
        </span>
      ),
    },
    {
      label: "Clicks",
      accessor: "total_clicks",
      position: "justify-center",
      width: "70px",
      formatter: (_: any, item: BoostCampaignItem) => (
        <span className="block px-2 text-center text-sm font-semibold text-headerColor tabular-nums">
          {Number(item.total_clicks || 0).toLocaleString()}
        </span>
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
                  className="inline-flex cursor-help items-center justify-center rounded-full text-slate-400 transition-colors hover:text-primaryColor focus-visible:text-primaryColor focus-visible:outline-none"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                sideOffset={6}
                className="max-w-64 rounded-lg bg-slate-900 px-3 py-2 text-left text-xs leading-relaxed normal-case text-white shadow-lg"
              >
                <p className="mb-0.5 font-semibold">Click-Through Rate (CTR)</p>
                <p className="font-normal text-slate-200">
                  Percentage of ad impressions that resulted in a click: (Clicks ÷ Impressions) × 100.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </span>
      ),
      accessor: "ctr",
      position: "justify-center",
      width: "80px",
      formatter: (_: any, item: BoostCampaignItem) => (
        <span className="block px-2 text-center text-sm font-semibold text-headerColor tabular-nums">
          {item.ctr_formatted || `${item.ctr || 0}%`}
        </span>
      ),
    },
    {
      label: "Status",
      accessor: "status",
      position: "justify-center",
      width: "105px",
      formatter: (_: any, item: BoostCampaignItem) => (
        <div className="flex justify-center px-2 py-3 whitespace-nowrap">
          <CommonStatusDropdown
            value={campaignState(item)}
            options={CAMPAIGN_STATUS_LABELS}
            readOnly
            className="w-24 justify-center"
          />
        </div>
      ),
    },
    {
      label: "\u00a0",
      accessor: "actions",
      position: "justify-center",
      width: "56px",
      formatter: (_: any, item: BoostCampaignItem) => {
        const isPublication = isPublicationCampaign(item);
        const state = campaignState(item);
        const canPause = item.can_pause ?? state === "active";
        const canResume = item.can_resume ?? state === "paused";
        const isBusy = actionLoadingId === item.id;
        const ended = state === "completed" || state === "cancelled";

        return (
          // Clicks in the menu (even from its portal) must not also open the row.
          <div className="flex justify-center px-2 py-3" onClick={(event) => event.stopPropagation()}>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={isBusy}
                  aria-label="Campaign actions"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-grayColor1 transition-colors outline-none hover:bg-gray-100 hover:text-headerColor focus-visible:ring-2 focus-visible:ring-primaryColor/30 disabled:cursor-wait data-[state=open]:bg-gray-100 data-[state=open]:text-headerColor"
                >
                  {/* A round ring spins evenly; an open icon wobbles on half pixels */}
                  {isBusy ? (
                    <span aria-hidden className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-primaryColor will-change-transform" />
                  ) : (
                    <MoreVertical className="h-4.5 w-4.5" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-50 w-56 bg-white p-1 shadow-lg">
                <DropdownMenuItem className={menuItemClass} onSelect={() => setInsightsId(item.id)}>
                  <BarChart3 className="h-4 w-4" />
                  View insights
                </DropdownMenuItem>
                {canPause && (
                  <DropdownMenuItem
                    className={menuItemClass}
                    onSelect={() => runAction(item.id, "pause")}
                  >
                    <Pause className="h-4 w-4" />
                    Pause campaign
                  </DropdownMenuItem>
                )}
                {canResume && (
                  <DropdownMenuItem
                    className={menuItemClass}
                    onSelect={() => runAction(item.id, "resume")}
                  >
                    <Play className="h-4 w-4" />
                    Resume campaign
                  </DropdownMenuItem>
                )}
                {ended && item.boostable && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className={menuItemClass}>
                      <Link
                        href={
                          isPublication
                            ? `/mu/publications/${item.boostable_id}/boosting-plan`
                            : `/mu/products/${item.boostable_id}/boosting-plan`
                        }
                      >
                        <Zap className="h-4 w-4" />
                        Boost again
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-3 border-b border-borderColor pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold text-headerColor sm:text-2xl">
            Advertisement Management Dashboard
          </h1>
          <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
            {firstName ? `Welcome back, ${firstName}! ` : ""}Track how your boosted products and
            publications are performing. Select a campaign to see its insights.
          </p>
        </div>
        <Link
          href="/mu/analytics/advertisement"
          className="inline-flex shrink-0 items-center gap-1 self-start text-sm font-semibold text-primaryColor hover:underline sm:self-auto"
        >
          View full analytics
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <StateCardSkleton />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {stateCards.map((card) => (
            <CommonStateCard key={card.title} {...card} />
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-borderColor/80 bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-borderColor/70 px-5 py-4 xl:flex-row xl:items-center">
          <div>
            <h2 className="text-base font-bold text-headerColor sm:text-lg">
              Your Advertisement Listings
            </h2>
            <p className="mt-0.5 text-xs text-grayColor1 tabular-nums">
              {listTotal === 0 ? (
                "No campaigns to show"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-descriptionColor">
                    {listFrom}–{listTo}
                  </span>{" "}
                  of <span className="font-semibold text-descriptionColor">{listTotal}</span>{" "}
                  {listTotal === 1 ? "campaign" : "campaigns"}
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:items-center">
            <div className="w-full sm:col-span-2 lg:w-56">
              <Search placeHolder="Search product or publication..." className="h-9.5 w-full" />
            </div>
            <div className="w-full lg:w-34">
              <SelecteInputField
                value={typeFilter}
                onChange={(val) => setTypeFilter(val)}
                options={typeOptions}
                className="h-9.5! rounded-lg border border-borderColor bg-white text-sm font-medium shadow-none"
                lockScroll={false}
              />
            </div>
            <div className="w-full lg:w-38">
              <SelecteInputField
                value={networkFilter}
                onChange={(val) => setNetworkFilter(val)}
                options={networkOptions}
                className="h-9.5! rounded-lg border border-borderColor bg-white text-sm font-medium shadow-none"
                lockScroll={false}
              />
            </div>
            <div className="w-full sm:col-span-2 lg:col-span-1 lg:w-34">
              <SelecteInputField
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={statusOptions}
                className="h-9.5! rounded-lg border border-borderColor bg-white text-sm font-medium shadow-none"
                lockScroll={false}
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-descriptionColor">
            <Loader2 className="h-6 w-6 animate-spin text-primaryColor" />
            <span className="text-sm font-medium">Loading campaigns...</span>
          </div>
        ) : (
          <DynamicTable
            mobileCard={{
              primary: "product_name",
              actions: "actions",
              details: ["starts_at"],
              status: "status",
              meta: (item: BoostCampaignItem) => (
                <>
                  <MobileCardFact
                    icon={<OpenEyeIcon />}
                    value={Number(item.total_impressions || 0).toLocaleString()}
                    label="impressions"
                  />
                  <MobileCardFact
                    icon={<MousePointerClick />}
                    value={Number(item.total_clicks || 0).toLocaleString()}
                    label="clicks"
                  />
                  <MobileCardFact
                    icon={<BarChart3 />}
                    value={item.ctr_formatted || `${item.ctr || 0}%`}
                    label="CTR"
                  />
                </>
              ),
              aside: (item: BoostCampaignItem) => (
                <MobileCardFact
                  icon={<Wallet />}
                  value={item.amount_paid_formatted || `$${Number(item.amount_paid || 0).toFixed(2)}`}
                  label={`· ${item.duration_days} ${item.duration_days === 1 ? "day" : "days"}`}
                />
              ),
            }}
            columns={columns}
            data={campaignsList}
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
              border: "border-b last:border-b-0 border-x-0 border-borderColor/60",
              rowClickable: true,
              rowClick: (row: BoostCampaignItem) => setInsightsId(row.id),
            }}
            noDataMessage={
              hasFilters
                ? "No campaigns match your search or filters."
                : "You have not boosted a product or publication yet."
            }
          />
        )}

        {meta && meta.total > 0 && (
          <div className="border-t border-borderColor/60 bg-[#FAFBFD] px-5 py-3.5">
            <Pagination
              page={listPage}
              pageSize={listPageSize}
              total={meta.total}
              totalPages={meta.last_page}
              onPageChange={(p) => setPage(p)}
              showPageSize
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              pageSizeOptions={[10, 15, 20, 30]}
            />
          </div>
        )}
      </div>

      <CampaignInsightsSheet
        key={insightsId ?? "closed"}
        campaignId={insightsId}
        onClose={() => setInsightsId(null)}
        onAction={runAction}
        busyId={actionLoadingId}
      />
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

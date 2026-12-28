"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useGetBoostCampaignInsightsQuery } from "@/feature/slice/jobs/boostingSlice";
import { BoostCampaignItem } from "@/types/boosting";
import dayjs from "dayjs";
import { FileText, Loader2, Pause, Play, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CHART_COLOR = "#04a1b7"; // the site's primary teal, checked for contrast on white

type Metric = "impressions" | "clicks";

interface InsightsData {
  campaign: BoostCampaignItem;
  summary: {
    impressions: number;
    clicks: number;
    reach: number;
    ctr: number;
    amount_paid: number;
    cost_per_click: number | null;
    cost_per_thousand_impressions: number | null;
    best_day: string | null;
    best_day_impressions: number;
  };
  daily: { date: string; impressions: number; clicks: number }[];
  placements: {
    placement: string;
    label: string;
    impressions: number;
    clicks: number;
    ctr: number;
    share: number;
  }[];
}

interface CampaignInsightsSheetProps {
  campaignId: number | null;
  onClose: () => void;
  /** Pause or resume, run by the list so its row and the panel stay in step. */
  onAction: (campaignId: number, action: "pause" | "resume") => void;
  busyId: number | null;
}

const money = (value: number | null | undefined) =>
  value == null ? "—" : `$${Number(value).toFixed(2)}`;

function DayTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: { payload: { date: string; impressions: number; clicks: number } }[];
  metric: Metric;
}) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return (
    <div className="rounded-lg border border-borderColor/80 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-headerColor">{dayjs(day.date).format("ddd, MMM D")}</p>
      <p className={metric === "impressions" ? "font-semibold text-headerColor" : "text-descriptionColor"}>
        {day.impressions.toLocaleString()} {day.impressions === 1 ? "impression" : "impressions"}
      </p>
      <p className={metric === "clicks" ? "font-semibold text-headerColor" : "text-descriptionColor"}>
        {day.clicks.toLocaleString()} {day.clicks === 1 ? "click" : "clicks"}
      </p>
    </div>
  );
}

/** The side panel of one boost: its daily trend, where it was shown, reach and cost. */
export default function CampaignInsightsSheet({
  campaignId,
  onClose,
  onAction,
  busyId,
}: CampaignInsightsSheetProps) {
  const [metric, setMetric] = useState<Metric>("impressions");
  const { data, isLoading, isError } = useGetBoostCampaignInsightsQuery(campaignId ?? 0, {
    skip: !campaignId,
  });
  const insights: InsightsData | undefined = data?.data;
  const campaign = insights?.campaign;

  const isPublication =
    campaign?.ad_type === "publication" || Boolean(campaign?.boostable_type?.includes("Publication"));
  const name = campaign?.boostable?.product_name || campaign?.boostable?.title || "Deleted item";
  const imageUrl = campaign?.boostable?.image_url;
  const hasImage = Boolean(imageUrl) && !String(imageUrl).toLowerCase().endsWith(".pdf");
  const isPaused = Boolean(campaign?.is_paused || campaign?.status === "paused");
  const isScheduled =
    Boolean(campaign?.is_active || campaign?.status === "active") &&
    Boolean(campaign?.starts_at && dayjs(campaign.starts_at).isAfter(dayjs()));
  const isRunning = Boolean(campaign?.is_active || campaign?.status === "active") && !isScheduled;
  const hasEnded = Boolean(campaign) && !isRunning && !isPaused && !isScheduled;
  const progress = Math.max(0, Math.min(100, Number(campaign?.progress_percentage ?? 0)));
  const busy = campaign ? busyId === campaign.id : false;
  const summary = insights?.summary;
  const daily = insights?.daily ?? [];
  const hasActivity = daily.some((day) => day.impressions > 0 || day.clicks > 0);

  return (
    <Sheet open={Boolean(campaignId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        overlayClassName="z-120"
        className="z-120 w-full gap-0 overflow-y-auto bg-white p-0 sm:max-w-xl"
      >
        <SheetHeader className="border-b border-borderColor/70 px-6 py-5">
          <SheetTitle className="text-lg font-bold text-headerColor">Campaign insights</SheetTitle>
          <SheetDescription className="text-xs text-grayColor1">
            How this boost has performed, day by day.
          </SheetDescription>
        </SheetHeader>

        {isLoading || !campaignId ? (
          <div className="flex flex-1 items-center justify-center gap-2 py-24 text-sm text-descriptionColor">
            <Loader2 className="h-5 w-5 animate-spin text-primaryColor" />
            Loading insights...
          </div>
        ) : isError || !insights || !campaign ? (
          <p className="px-6 py-24 text-center text-sm text-descriptionColor">
            The insights for this campaign could not be loaded. Please try again.
          </p>
        ) : (
          <div className="space-y-6 px-6 py-5">
            {/* The boosted item and its run */}
            <section className="rounded-xl border border-borderColor/70 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-borderColor/70 bg-slate-50">
                  {hasImage ? (
                    <Image src={imageUrl} alt={name} width={48} height={48} className="h-full w-full object-cover" />
                  ) : isPublication ? (
                    <FileText className="h-5 w-5 text-primaryColor" />
                  ) : (
                    <span className="text-sm font-bold text-primaryColor">{name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-headerColor" title={name}>
                    {name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-grayColor1">
                    {isPublication ? "Publication" : "Product"} ·{" "}
                    {campaign.boost_package?.name || `${campaign.duration_days}-day boost`} ·{" "}
                    {money(summary?.amount_paid)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-grayColor1">
                  <span>{dayjs(campaign.starts_at).format("MMM D, YYYY")}</span>
                  <span>{dayjs(campaign.ends_at).format("MMM D, YYYY")}</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${isRunning ? "bg-purple-500" : isPaused ? "bg-amber-400" : "bg-slate-300"}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-medium text-descriptionColor">
                  {isScheduled
                    ? `Starts ${dayjs(campaign.starts_at).format("MMM D, YYYY")}, right after the current boost ends`
                    : isPaused
                      ? `Paused${campaign.freeze_days_remaining != null ? ` · resume within ${campaign.freeze_days_remaining} days` : ""}`
                      : isRunning
                        ? campaign.boost_remaining_text
                        : `Ended ${dayjs(campaign.ends_at).format("MMM D, YYYY")}`}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {campaign.can_pause && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAction(campaign.id, "pause")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-borderColor bg-white px-3.5 text-sm font-medium text-headerColor transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />}
                    Pause campaign
                  </button>
                )}
                {campaign.can_resume && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAction(campaign.id, "resume")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primaryColor px-3.5 text-sm font-medium text-white transition-colors hover:bg-primaryColor/90 disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    Resume campaign
                  </button>
                )}
                {hasEnded && campaign.boostable && (
                  <Link
                    href={
                      isPublication
                        ? `/mu/publications/${campaign.boostable_id}/boosting-plan`
                        : `/mu/products/${campaign.boostable_id}/boosting-plan`
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-3.5 text-sm font-semibold text-purple-700 transition-colors hover:bg-purple-50"
                  >
                    <Zap className="h-4 w-4 fill-purple-600 text-purple-600" />
                    Boost again
                  </Link>
                )}
              </div>
            </section>

            {/* Headline numbers */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Impressions", value: summary?.impressions.toLocaleString() ?? "0" },
                { label: "Reach", value: summary?.reach.toLocaleString() ?? "0", hint: "Different people who saw it" },
                { label: "Clicks", value: summary?.clicks.toLocaleString() ?? "0" },
                { label: "CTR", value: `${summary?.ctr ?? 0}%`, hint: "Clicks ÷ impressions" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-slate-50 px-3 py-2.5" title={stat.hint}>
                  <p className="text-[11px] font-medium text-grayColor1">{stat.label}</p>
                  <p className="mt-0.5 text-lg font-bold text-headerColor tabular-nums">{stat.value}</p>
                </div>
              ))}
            </section>

            {/* Daily trend: one measure at a time, so it never needs two scales */}
            <section>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-headerColor">Daily performance</h3>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="tablist" aria-label="Measure">
                  {(["impressions", "clicks"] as Metric[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={metric === key}
                      onClick={() => setMetric(key)}
                      className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                        metric === key ? "bg-white text-headerColor shadow-xs" : "text-grayColor1 hover:text-headerColor"
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              {daily.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-borderColor py-10 text-center text-xs text-grayColor1">
                  This boost has not started yet. Its numbers will show here once it runs.
                </p>
              ) : (
                <div className="relative mt-3 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={daily} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap={2}>
                      <CartesianGrid vertical={false} stroke="#EEF2F6" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value) => dayjs(value).format("MMM D")}
                        tick={{ fontSize: 11, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={16}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(4, 161, 183, 0.08)" }}
                        content={<DayTooltip metric={metric} />}
                      />
                      <Bar dataKey={metric} fill={CHART_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                  {!hasActivity && (
                    <p className="absolute inset-0 flex items-center justify-center text-xs text-grayColor1">
                      No impressions or clicks yet.
                    </p>
                  )}
                </div>
              )}
              {summary?.best_day && (
                <p className="mt-2 text-xs text-grayColor1">
                  Best day:{" "}
                  <span className="font-semibold text-descriptionColor">
                    {dayjs(summary.best_day).format("ddd, MMM D")}
                  </span>{" "}
                  with {summary.best_day_impressions.toLocaleString()} impressions
                </p>
              )}
            </section>

            {/* Where it was shown */}
            <section>
              <h3 className="text-sm font-semibold text-headerColor">Where it was shown</h3>
              {insights.placements.length === 0 ? (
                <p className="mt-3 text-xs text-grayColor1">Not shown anywhere yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {insights.placements.map((place) => (
                    <li key={place.placement}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-headerColor">{place.label}</span>
                        <span className="text-descriptionColor tabular-nums">
                          {place.impressions.toLocaleString()} impr. · {place.clicks.toLocaleString()}{" "}
                          {place.clicks === 1 ? "click" : "clicks"} · {place.share}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${place.share}%`, backgroundColor: CHART_COLOR }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* What it cost */}
            <section className="rounded-xl border border-borderColor/70">
              <h3 className="border-b border-borderColor/70 px-4 py-2.5 text-sm font-semibold text-headerColor">
                Cost
              </h3>
              <dl className="divide-y divide-borderColor/60 text-sm">
                {[
                  ["Amount paid", money(summary?.amount_paid)],
                  ["Cost per click", money(summary?.cost_per_click)],
                  ["Cost per 1,000 impressions", money(summary?.cost_per_thousand_impressions)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between px-4 py-2.5">
                    <dt className="text-descriptionColor">{label}</dt>
                    <dd className="font-semibold text-headerColor tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

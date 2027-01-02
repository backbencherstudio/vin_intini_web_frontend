"use client";

import dayjs from "@/lib/dayjs";
import { ProfileViewersTrendPoint } from "@/lib/type";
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

type TrendUnit = "day" | "week";

const BAR_COLOR = "#04a1b7"; // primaryColor
const GRID_COLOR = "#ececee";
const AXIS_TEXT = "#8a8a8f";

const pointLabel = (point: ProfileViewersTrendPoint, unit: TrendUnit) =>
  unit === "day"
    ? dayjs(point.start).format("ddd, MMM D")
    : `${dayjs(point.start).format("MMM D")} – ${dayjs(point.end).format("MMM D")}`;

const viewersLabel = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "viewer" : "viewers"}`;

function PointTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: { payload: ProfileViewersTrendPoint }[];
  unit: TrendUnit;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-md border border-borderColor bg-white px-3 py-2 text-xs shadow-md">
      <p className="text-descriptionColor">{pointLabel(point, unit)}</p>
      <p className="mt-0.5 font-semibold text-headerColor">
        {viewersLabel(point.viewers)}
      </p>
    </div>
  );
}

// Room one "MMM D" label needs on the x-axis, gap included.
const LABEL_WIDTH = 56;
const LABEL_STEPS: Record<TrendUnit, number[]> = {
  day: [1, 2, 3, 5, 7, 10, 15, 30],
  week: [1, 2, 3, 4, 6, 8, 13],
};

/**
 * Bars to label, every `step` bars counted back from the latest, so the labels are
 * evenly spaced and the latest bar always has one. Recharts' own thinning
 * (preserveStartEnd) kept the first and last label and dropped others unevenly.
 */
function axisTicks(
  points: ProfileViewersTrendPoint[],
  unit: TrendUnit,
  chartWidth: number,
): string[] {
  const fit = Math.max(1, Math.floor(chartWidth / LABEL_WIDTH));
  const step =
    LABEL_STEPS[unit].find(
      (candidate) => Math.ceil(points.length / candidate) <= fit,
    ) ?? points.length;

  return points
    .filter((_, index) => (points.length - 1 - index) % step === 0)
    .map((point) => point.start);
}

function change(points: ProfileViewersTrendPoint[], unit: TrendUnit) {
  const current = points.at(-1)?.viewers ?? 0;
  const previous = points.at(-2)?.viewers ?? 0;

  if (previous === 0) {
    return null;
  }

  const percent = Math.round(((current - previous) / previous) * 100);
  return `${percent > 0 ? "+" : ""}${percent}% vs. ${unit === "day" ? "yesterday" : "the week before"}`;
}

/**
 * LinkedIn-style bar chart of profile viewers over the chosen period: per day for 7 and
 * 30 days, per Monday–Sunday week for 90 days. Counts only, so every member sees it.
 */
export default function ProfileViewersTrendChart({
  unit,
  points,
  periodDays,
}: {
  unit: TrendUnit;
  points: ProfileViewersTrendPoint[];
  periodDays: number;
}) {
  const [chartWidth, setChartWidth] = useState(0);
  const latest = points.at(-1)?.viewers ?? 0;
  const delta = change(points, unit);
  // Until the container is measured, assume a desktop-width chart.
  const ticks = axisTicks(points, unit, chartWidth || 640);

  return (
    // Sits inside the summary card, under its total and period picker.
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold text-headerColor">
          Viewers per {unit}
        </h2>
        <p className="text-xs text-descriptionColor">
          <span className="font-semibold text-headerColor">
            {viewersLabel(latest)}
          </span>{" "}
          {unit === "day" ? "today" : "this week"}
          {delta ? ` · ${delta}` : ""}
        </p>
      </div>

      <div className="mt-4 h-48 [&_*:focus]:outline-none" aria-hidden="true">
        <ResponsiveContainer
          width="100%"
          height="100%"
          onResize={(width) => setChartWidth(width)}
        >
          {/* No keyboard focus: a click focused the chart and the browser drew an outline
              around the bars. Screen readers get the table below, the chart is aria-hidden. */}
          <BarChart
            data={points}
            margin={{ top: 4, right: 4, bottom: 0, left: -24 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke={GRID_COLOR} />
            <XAxis
              dataKey="start"
              tickFormatter={(value: string) => dayjs(value).format("MMM D")}
              tick={{ fontSize: 11, fill: AXIS_TEXT }}
              tickLine={false}
              axisLine={{ stroke: GRID_COLOR }}
              ticks={ticks}
              interval={0}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: AXIS_TEXT }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              content={<PointTooltip unit={unit} />}
              cursor={{ fill: "rgba(4, 161, 183, 0.08)" }}
            />
            <Bar
              dataKey="viewers"
              fill={BAR_COLOR}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* The same numbers for screen readers. */}
      <table className="sr-only">
        <caption>
          Profile viewers per {unit}, past {periodDays} days
        </caption>
        <thead>
          <tr>
            <th scope="col">{unit === "day" ? "Day" : "Week"}</th>
            <th scope="col">Viewers</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.start}>
              <td>{pointLabel(point, unit)}</td>
              <td>{point.viewers}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

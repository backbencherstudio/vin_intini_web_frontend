"use client";

import dayjs from "@/lib/dayjs";
import { ProfileViewersWeek } from "@/lib/type";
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

const BAR_COLOR = "#04a1b7"; // primaryColor
const GRID_COLOR = "#ececee";
const AXIS_TEXT = "#8a8a8f";

const weekRange = (week: ProfileViewersWeek) =>
  `${dayjs(week.week_start).format("MMM D")} – ${dayjs(week.week_end).format("MMM D")}`;

const viewersLabel = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "viewer" : "viewers"}`;

function WeekTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ProfileViewersWeek }[];
}) {
  const week = payload?.[0]?.payload;
  if (!active || !week) {
    return null;
  }

  return (
    <div className="rounded-md border border-borderColor bg-white px-3 py-2 text-xs shadow-md">
      <p className="text-descriptionColor">{weekRange(week)}</p>
      <p className="mt-0.5 font-semibold text-headerColor">
        {viewersLabel(week.viewers)}
      </p>
    </div>
  );
}

// Room one "MMM D" label needs on the x-axis, gap included.
const LABEL_WIDTH = 56;
const LABEL_STEPS = [1, 2, 3, 4, 6, 8, 13];

/**
 * Week starts to label, every `step` weeks counted back from the current week, so the
 * labels are evenly spaced and the latest week always has one. Recharts' own thinning
 * (preserveStartEnd) kept the first and last label and dropped others unevenly.
 */
function axisTicks(weeks: ProfileViewersWeek[], chartWidth: number): string[] {
  const fit = Math.max(1, Math.floor(chartWidth / LABEL_WIDTH));
  const step =
    LABEL_STEPS.find((candidate) => Math.ceil(weeks.length / candidate) <= fit) ??
    weeks.length;

  return weeks
    .filter((_, index) => (weeks.length - 1 - index) % step === 0)
    .map((week) => week.week_start);
}

function weekChange(weeks: ProfileViewersWeek[]): string | null {
  const current = weeks.at(-1)?.viewers ?? 0;
  const previous = weeks.at(-2)?.viewers ?? 0;

  if (previous === 0) {
    return null;
  }

  const percent = Math.round(((current - previous) / previous) * 100);
  return `${percent > 0 ? "+" : ""}${percent}% vs. the week before`;
}

/**
 * LinkedIn-style weekly bar chart of profile viewers across the 90-day period.
 * Counts only, so it is shown to every member, with or without a plan.
 */
export default function ProfileViewersTrendChart({
  weeks,
  periodDays,
}: {
  weeks: ProfileViewersWeek[];
  periodDays: number;
}) {
  const [chartWidth, setChartWidth] = useState(0);
  const thisWeek = weeks.at(-1)?.viewers ?? 0;
  const change = weekChange(weeks);
  // Until the container is measured, assume a desktop-width chart.
  const ticks = axisTicks(weeks, chartWidth || 640);

  return (
    <section className="rounded-md border border-borderColor p-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="text-base font-semibold text-headerColor">
            Profile viewers per week
          </h2>
          <p className="text-xs text-descriptionColor">
            Past {periodDays} days
          </p>
        </div>
        <p className="text-xs text-descriptionColor">
          <span className="font-semibold text-headerColor">
            {viewersLabel(thisWeek)}
          </span>{" "}
          this week{change ? ` · ${change}` : ""}
        </p>
      </div>

      <div
        className="mt-4 h-48 [&_*:focus]:outline-none"
        aria-hidden="true"
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          onResize={(width) => setChartWidth(width)}
        >
          {/* No keyboard focus: a click focused the chart and the browser drew an outline
              around the bars. Screen readers get the table below, the chart is aria-hidden. */}
          <BarChart
            data={weeks}
            margin={{ top: 4, right: 4, bottom: 0, left: -24 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke={GRID_COLOR} />
            <XAxis
              dataKey="week_start"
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
              content={<WeekTooltip />}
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
        <caption>Profile viewers per week, past {periodDays} days</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Viewers</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.week_start}>
              <td>{weekRange(week)}</td>
              <td>{week.viewers}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

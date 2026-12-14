"use client";

import dayjs from "@/lib/dayjs";
import { ProfileViewersWeek } from "@/lib/type";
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
  const thisWeek = weeks.at(-1)?.viewers ?? 0;
  const change = weekChange(weeks);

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

      <div className="mt-4 h-48" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeks} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke={GRID_COLOR} />
            <XAxis
              dataKey="week_start"
              tickFormatter={(value: string) => dayjs(value).format("MMM D")}
              tick={{ fontSize: 11, fill: AXIS_TEXT }}
              tickLine={false}
              axisLine={{ stroke: GRID_COLOR }}
              interval="preserveStartEnd"
              minTickGap={24}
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

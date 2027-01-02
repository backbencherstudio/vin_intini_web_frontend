import { TrendingDown, TrendingUp } from "lucide-react";
import React from "react";

export interface CommonStateCardProps {
  title: string;
  total: number | string;
  growthPercentage?: number | string;
  badgeText?: string;
  isPositive?: boolean;
  growthText?: string;
  /** A plain line under the number, for cards that have no growth badge. */
  note?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  iconBg?: string;
  iconColor?: string;
  className?: string;
  /** Keeps the card in place while the numbers load: the value and the line under it become grey bars. */
  loading?: boolean;
}

export default function CommonStateCard({
  title,
  total,
  growthPercentage,
  badgeText,
  isPositive = true,
  growthText = "From last month",
  icon: Icon,
  note,
  iconBg,
  iconColor,
  className = "",
  loading = false,
}: CommonStateCardProps) {
  const displayTotal =
    typeof total === "number" ? total.toLocaleString() : total;

  return (
    <div
      className={`bg-white rounded-2xl border border-borderColor/80 p-4 sm:p-5 lg:gap-4 hover:shadow-xs transition-shadow ${className}`}
    >
      {/* Header: Icon + Label */}
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg || "bg-primaryColor/10"} ${iconColor || "text-primaryColor"}`}
          >
            {React.isValidElement(Icon) ? (
              Icon
            ) : (
              // @ts-ignore
              <Icon className="w-4 h-4" />
            )}
          </div>
        )}
        <span className="text-sm font-medium text-descriptionColor">
          {title}
        </span>
      </div>

      {loading ? (
        <>
          <div className="mt-2.5 h-8 w-20 animate-pulse rounded bg-slate-200/70 sm:h-9" />
          {(growthPercentage !== undefined || badgeText || note) && (
            <div className="mt-2 h-4 w-28 animate-pulse rounded bg-slate-200/70" />
          )}
        </>
      ) : (
        <>
          {/* Total Number */}
          <h3 className="text-2xl sm:text-3xl font-bold text-headerColor tabular-nums mt-2.5">
            {displayTotal}
          </h3>

          {/* Growth Badge + Description */}
          {(growthPercentage !== undefined || badgeText) && (
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-xs ${
                  isPositive
                    ? "bg-primaryColor/10 text-primaryColor"
                    : "bg-red-50 text-red-500"
                }`}
              >
                {isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>
                  {badgeText ?? `${isPositive ? "+" : "-"}${growthPercentage}%`}
                </span>
              </span>
              {growthText && (
                <span className="text-xs text-grayColor1">{growthText}</span>
              )}
            </div>
          )}
          {growthPercentage === undefined && !badgeText && note && (
            <p className="mt-2 text-xs text-grayColor1">{note}</p>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import React from "react";
import { BsSortUp, BsSortUpAlt } from "react-icons/bs";
import { HiOutlineSelector } from "react-icons/hi";

interface ColumnConfig {
  label: React.ReactNode;
  position?: "justify-center" | "justify-start" | "justify-end" | string;
  width?: any;
  accessor: string;
  sortable?: boolean;
  sortFunction?: () => void;
  formatter?: (value: any, row: any, i: number) => React.ReactNode;
}

interface SortConfig {
  key: string;
  direction: "ascending" | "descending";
}

interface DynamicTableProps {
  columns: ColumnConfig[];
  data: any[];
  currentPage?: number;
  itemsPerPage?: number;
  onPageChange?: (page: number) => void;
  onView?: (row: any) => void;
  onDelete?: (id: any) => void;
  noDataMessage?: string;
  sortConfig?: SortConfig | null;
  onSort?: (key: string) => void;
  header?: {
    bg?: string;
    padding?: string;
    text?: string;
    rounded?: string;
    fontWeight?: string;
    fontSize?: string;
    position?: "justify-center" | "justify-start" | "justify-end";
  };
  tableMinWidth?: string | number;
  tableMaxWidth?: string | number;
  minWidth?: string | number;
  className?: string;
  rowStyle?: {
    hover?: boolean;
    hoverbg?: string;
    bg?: string;
    border?: string;
    spaceing?: string;
    rowClickable?: boolean;
    rowClick?: (row: any) => void;
    cursorStype?: string;
    rowClickCheck?: string;
  };
  /**
   * Below md, show each row as a card instead of a table that scrolls sideways.
   * The card reuses the table's own cells, placed by accessor (see MobileCardConfig).
   */
  mobileCard?: MobileCardConfig;
}

/** Where a phone card places the table's cells. */
export interface MobileCardConfig {
  /** The head of the card: picture, title and sub lines (usually the first text column). */
  primary: string | ((row: any) => React.ReactNode);
  /** Top right, beside the head: the row's menu or view button. */
  actions?: string | ((row: any) => React.ReactNode);
  /** Full-width cells under the head, e.g. a schedule with its progress bar. */
  details?: string[];
  /** One quiet line of small facts under the head; use <MobileCardFact>. */
  meta?: (row: any) => React.ReactNode;
  /** Bottom left: the status badge or status changer. */
  status?: string | ((row: any) => React.ReactNode);
  /** Bottom right: a cell (by accessor) or anything else, e.g. counts as <MobileCardFact>. */
  aside?: string | ((row: any) => React.ReactNode);
  /** Each card in its own rounded box with a gap between them: for a list that is not inside a panel. */
  boxed?: boolean;
}

/** A small fact with an icon for a phone card: "👁 3 views". */
export function MobileCardFact({
  icon,
  value,
  label,
  className = "",
}: {
  icon?: React.ReactNode;
  value?: React.ReactNode;
  label?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 text-xs text-descriptionColor ${className}`}
    >
      {icon && (
        <span className="flex shrink-0 text-grayColor1 [&>svg]:h-3.5 [&>svg]:w-3.5">
          {icon}
        </span>
      )}
      {value !== undefined && (
        <span className="font-semibold text-headerColor tabular-nums">
          {value}
        </span>
      )}
      {label !== undefined && <span className="truncate">{label}</span>}
    </span>
  );
}

// The table's cells carry their own padding and centre themselves: line them up inside a card.
const CARD_CELL =
  "min-w-0 [&>*]:max-w-full [&>*]:p-0 [&>*]:justify-start [&>*]:text-left [&>.flex-col]:items-start [&>*]:mx-0";

export default function DynamicTable({
  columns,
  data,
  currentPage,
  itemsPerPage,
  onPageChange,
  onView,
  onDelete,
  noDataMessage = "No data found.",
  sortConfig,
  onSort,
  header = {
    position: "justify-start",
  },
  tableMinWidth,
  tableMaxWidth,
  minWidth,
  className,
  rowStyle,
  mobileCard,
}: DynamicTableProps) {
  // const totalPages = Math.ceil(data.length / itemsPerPage);
  // const data = data.slice(
  //   (currentPage - 1) * itemsPerPage,
  //   currentPage * itemsPerPage
  // );

  const resolvedMinWidth =
    tableMinWidth !== undefined
      ? typeof tableMinWidth === "number"
        ? `${tableMinWidth}px`
        : tableMinWidth
      : minWidth !== undefined
        ? typeof minWidth === "number"
          ? `${minWidth}px`
          : minWidth
        : undefined;

  const resolvedMaxWidth =
    tableMaxWidth !== undefined
      ? typeof tableMaxWidth === "number"
        ? `${tableMaxWidth}px`
        : tableMaxWidth
      : undefined;

  const renderSortIcon = (columnKey: string) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <HiOutlineSelector className="w-5 h-5 text-headerColor" />;
    }
    if (sortConfig.direction === "ascending") {
      return <BsSortUpAlt className="w-4.5 h-4.5" />;
    }
    return <BsSortUp className="w-4.5 h-4.5" />;
  };

  const isRowClickable = (row: any) => {
    const checkFields = rowStyle?.rowClickCheck
      ? rowStyle.rowClickCheck.split(",").map((f) => f.trim())
      : [];
    const passesCheck =
      checkFields.length > 0
        ? checkFields.every((f) => Boolean(row?.[f]))
        : true;
    return Boolean(rowStyle?.rowClickable && passesCheck);
  };

  const cell = (col: ColumnConfig, row: any, i: number) =>
    col.formatter
      ? col.formatter(row[col.accessor], row, i)
      : row[col.accessor];

  const columnByAccessor = (accessor?: string) =>
    accessor ? columns.find((col) => col.accessor === accessor) : undefined;
  const cellFor = (
    slot: string | ((row: any) => React.ReactNode) | undefined,
    row: any,
    i: number,
  ) => {
    if (typeof slot === "function") return slot(row);
    const col = columnByAccessor(slot);
    return col ? cell(col, row, i) : null;
  };

  // Only the table's own cells need lining up; content a page passes for the card is used as it is.
  const slotClass = (slot: unknown) =>
    typeof slot === "function" ? "min-w-0" : CARD_CELL;

  const cards = mobileCard && (
    <div className="md:hidden">
      {data.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-Gray-Black-400">
          {noDataMessage}
        </p>
      ) : (
        <ul
          className={
            mobileCard.boxed ? "space-y-3" : "divide-y divide-borderColor/60"
          }
        >
          {data.map((row, i) => {
            const clickable = isRowClickable(row);
            const meta = mobileCard.meta?.(row);
            const aside = cellFor(mobileCard.aside, row, i);
            const status = cellFor(mobileCard.status, row, i);
            return (
              <li
                key={row?.id ?? i}
                className={`px-4 py-4 ${mobileCard.boxed ? "rounded-xl border border-borderColor shadow-[0_1px_2px_rgba(16,24,40,0.04)]" : ""} ${rowStyle?.bg || "bg-white"} ${clickable ? "cursor-pointer active:bg-slate-50" : ""}`}
                onClick={() =>
                  clickable && rowStyle?.rowClick
                    ? rowStyle.rowClick(row)
                    : null
                }
              >
                <div className="flex items-start gap-2">
                  <div className={`flex-1 ${slotClass(mobileCard.primary)}`}>
                    {cellFor(mobileCard.primary, row, i)}
                  </div>
                  {mobileCard.actions && (
                    <div
                      className={`-mr-2 -mt-1 shrink-0 ${slotClass(mobileCard.actions)}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {cellFor(mobileCard.actions, row, i)}
                    </div>
                  )}
                </div>

                {mobileCard.details?.map((accessor) => (
                  <div
                    key={accessor}
                    className={`mt-3 [&>*]:w-full ${CARD_CELL}`}
                  >
                    {cellFor(accessor, row, i)}
                  </div>
                ))}

                {meta && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {meta}
                  </div>
                )}

                {(status || aside) && (
                  <div
                    className="mt-3 flex items-center justify-between gap-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={slotClass(mobileCard.status)}>{status}</div>
                    <div
                      className={`flex flex-wrap items-center justify-end gap-x-4 gap-y-1 ${slotClass(mobileCard.aside)}`}
                    >
                      {aside}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <>
      {cards}
      <div
        className={`w-full h-full grid ${mobileCard ? "max-md:hidden" : ""}`}
      >
        {/* Table Wrapper with Border & Radius */}
        <div className="overflow-hidden h-full">
          <div className="overflow-x-auto ">
            <table
              style={{
                ...(resolvedMinWidth ? { minWidth: resolvedMinWidth } : {}),
                ...(resolvedMaxWidth ? { maxWidth: resolvedMaxWidth } : {}),
              }}
              className={`w-full text-left ${rowStyle?.spaceing || ""} ${className || ""}`}
            >
              <thead className="sticky top-0">
                <tr style={{ borderRadius: "100%" }} className="text-center">
                  {columns.map((col, index) => (
                    <th
                      key={index}
                      style={{ minWidth: col.width || "auto" }}
                      className="whitespace-nowrap text-sm font-normal capitalize  text-descriptionColor"
                      // onClick={() =>
                      //   col.sortable && onSort && onSort(col.accessor)
                      // }
                    >
                      <div
                        className={`flex gap-1.5 ${col?.position} ${col.sortable ? "cursor-pointer" : ""} ${index === 0 ? "rounded-tl-lg" : ""} ${index === columns.length - 1 ? "rounded-tr-lg" : ""}`}
                        style={{
                          background: header?.bg,
                          padding: header?.padding,
                          color: header?.text,
                          fontWeight: header?.fontWeight,
                          fontSize: header?.fontSize,
                        }}
                      >
                        {col?.sortable && (
                          <button
                            onClick={col.sortFunction}
                            className="cursor-pointer p-px rounded hover:bg-gray-300 transition-colors duration-300"
                          >
                            {renderSortIcon(col.accessor)}
                          </button>
                        )}
                        {col.label}
                      </div>
                    </th>
                  ))}
                  {(onView || onDelete) && (
                    <th className="px-4 py-3 text-base font-medium text-Gray-Black-400 border-b border-border">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.length > 0 ? (
                  data.map((row, i) => {
                    const checkFields = rowStyle?.rowClickCheck
                      ? rowStyle.rowClickCheck.split(",").map((f) => f.trim())
                      : [];
                    const passesCheck =
                      checkFields.length > 0
                        ? checkFields.every((f) => Boolean(row?.[f]))
                        : true;
                    const isClickable = Boolean(
                      rowStyle?.rowClickable && passesCheck,
                    );
                    const cursorClass =
                      rowStyle?.cursorStype ||
                      (isClickable ? "cursor-pointer" : "cursor-default");

                    return (
                      <tr
                        key={i}
                        className={`w-full h-full ${rowStyle?.hover ? rowStyle.hoverbg : ""} ${rowStyle?.bg || "bg-white"} ${rowStyle?.border ? `border ${rowStyle.border}` : ""} ${cursorClass}`}
                        onClick={() =>
                          isClickable && rowStyle?.rowClick
                            ? rowStyle.rowClick(row)
                            : null
                        }
                      >
                        {columns.map((col, idx) => (
                          <td
                            key={idx}
                            style={{ width: col.width || "auto" }}
                            className="text-Gray-Black-400"
                          >
                            {col.formatter
                              ? col.formatter(row[col.accessor], row, i)
                              : row[col.accessor]}
                          </td>
                        ))}
                        {(onView || onDelete) && (
                          <td className="px-4 py-3 flex gap-4 items-center">
                            {onView && (
                              <span
                                className="text-sm underline text-Gray-Black-400  cursor-pointer"
                                onClick={() => onView(row)}
                              >
                                View details
                              </span>
                            )}
                            {onDelete && (
                              <Image
                                onClick={() => onDelete(row.id)}
                                src="/dashboard/icon/delete.svg"
                                alt="delete"
                                width={16}
                                height={16}
                                className="h-4 w-4 cursor-pointer"
                              />
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={columns.length + 1}
                      className="px-4 py-10 text-center text-Gray-Black-400 text-sm"
                    >
                      {noDataMessage}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

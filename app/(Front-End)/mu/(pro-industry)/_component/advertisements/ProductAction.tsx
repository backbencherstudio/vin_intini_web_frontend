"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BarChart3, Eye, MoreVertical, Pencil, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import AdvertisementDeleteModal from "./AdvertisementDeleteModal";

export const PLAN_ENDED_HINT =
  "Boosting and editing need an active Industry Pro plan. Your product stays live.";

const itemClass =
  "flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-sm text-descriptionColor";

export function isProductBoosted(row: any) {
  return Boolean(row.is_boosted || (row.boost_days_left && row.boost_days_left > 0));
}

interface ProductActionProps {
  row: any;
  /** False once the owner's Industry Pro plan has ended: the product can then only be viewed or deleted. */
  canManage: boolean;
  /** Opens the product's details, held by the page so one modal serves every row. */
  onView?: (productId: number) => void;
  /** Opens the insights of the product's running boost. */
  onInsights?: (campaignId: number) => void;
}

/** Row actions of the company's product list, behind one "more" button. */
export default function ProductAction({ row, canManage, onView, onInsights }: ProductActionProps) {
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const isRejected = row.status?.toLowerCase() === "rejected";
  const isBoosted = isProductBoosted(row);
  const lockedHint = isRejected ? "Rejected by admin" : "Needs Industry Pro";
  const canChange = canManage && !isRejected;

  return (
    <>
      <div className="flex justify-center px-2 py-3">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${row.product_name ?? "product"}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-grayColor1 transition-colors outline-none hover:bg-gray-100 hover:text-headerColor focus-visible:ring-2 focus-visible:ring-primaryColor/30 data-[state=open]:bg-gray-100 data-[state=open]:text-headerColor"
            >
              <MoreVertical className="h-4.5 w-4.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-50 w-56 bg-white p-1 shadow-lg">
            <DropdownMenuItem className={itemClass} onSelect={() => onView?.(row.id)}>
              <Eye className="h-4 w-4" />
              View details
            </DropdownMenuItem>
            {isBoosted && row.ad_campaign_id && onInsights && (
              <DropdownMenuItem
                className={itemClass}
                onSelect={() => onInsights(Number(row.ad_campaign_id))}
              >
                <BarChart3 className="h-4 w-4" />
                Boost insights
              </DropdownMenuItem>
            )}
            {canChange ? (
              <DropdownMenuItem asChild className={itemClass}>
                <Link href={`/mu/products/${row.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  Edit product
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled className={itemClass}>
                <Pencil className="h-4 w-4" />
                Edit product
                <span className="ml-auto text-[11px] text-grayColor1">{lockedHint}</span>
              </DropdownMenuItem>
            )}
            {!isBoosted && canChange && (
              <DropdownMenuItem asChild className={itemClass}>
                <Link href={`/mu/products/${row.id}/boosting-plan`}>
                  <Zap className="h-4 w-4" />
                  Boost product
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={`${itemClass} text-red-600 focus:bg-red-50 focus:text-red-700 [&_svg]:text-red-600!`}
              onSelect={() => setDeleteModalOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete product
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {deleteModalOpen && (
        <AdvertisementDeleteModal
          open={deleteModalOpen}
          setOpen={setDeleteModalOpen}
          adId={row.id}
        />
      )}
    </>
  );
}

/** The "Promotion" cell: the live boost with its numbers, or the button to start one. */
export function ProductBoostCell({ row, canManage, onInsights }: ProductActionProps) {
  const isRejected = row.status?.toLowerCase() === "rejected";

  if (isProductBoosted(row)) {
    const left =
      row.boost_remaining_text ||
      (row.boost_days_left ? `${row.boost_days_left} days left` : null);
    const impressions = Number(row.impressions_count ?? 0);
    const clicks = Number(row.clicks_count ?? 0);
    const canOpen = Boolean(row.ad_campaign_id && onInsights);
    return (
      <button
        type="button"
        disabled={!canOpen}
        onClick={() => canOpen && onInsights?.(Number(row.ad_campaign_id))}
        className="group mx-auto flex flex-col items-center gap-1 rounded-lg px-2 py-2 enabled:cursor-pointer"
        title={canOpen ? "See how the boost is doing" : undefined}
      >
        <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-purple-700 transition-colors group-enabled:group-hover:bg-purple-100">
          <Zap className="h-3 w-3 fill-purple-600 text-purple-600" />
          Boosted
        </span>
        {left && <span className="text-[11px] whitespace-nowrap text-grayColor1">{left}</span>}
        <span className="text-[11px] whitespace-nowrap text-descriptionColor tabular-nums">
          {impressions.toLocaleString()} impr. · {clicks.toLocaleString()}{" "}
          {clicks === 1 ? "click" : "clicks"}
        </span>
      </button>
    );
  }

  if (isRejected || !canManage) {
    return (
      <div className="flex justify-center px-2 py-3">
        <span
          title={isRejected ? "Rejected products cannot be boosted" : PLAN_ENDED_HINT}
          className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold whitespace-nowrap text-slate-400"
        >
          <Zap className="h-3.5 w-3.5 fill-slate-300" />
          Boost
        </span>
      </div>
    );
  }

  return (
    <div className="flex justify-center px-2 py-3">
      <Link
        href={`/mu/products/${row.id}/boosting-plan`}
        title="Show this product at the top of its network"
        className="group inline-flex h-8 items-center gap-1 rounded-lg border border-borderColor bg-white px-3 text-xs font-semibold whitespace-nowrap text-descriptionColor transition-colors hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 active:scale-95"
      >
        <Zap className="h-3.5 w-3.5 text-grayColor1 transition-colors group-hover:fill-purple-600 group-hover:text-purple-600" />
        Boost
      </Link>
    </div>
  );
}

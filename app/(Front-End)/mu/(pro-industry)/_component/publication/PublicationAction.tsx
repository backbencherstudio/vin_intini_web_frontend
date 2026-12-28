"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BarChart3,
  ExternalLink,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import PublicationBoostResponseModal from "./PublicationBoostResponseModal";
import PublicationDeleteModal from "./PublicationDeleteModal";
import PublicationViewModal from "./PublicationViewModal";

interface PublicationActionProps {
  row: { id: string | number; [key: string]: any };
  ispremium: boolean;
  /** False once the member's plan has ended (or is not known yet): view and delete only. */
  canManage?: boolean;
}

const PLAN_ENDED_HINT = "Your plan has ended: subscribe again to edit or boost";

const itemClass =
  "flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-sm text-descriptionColor";

export function isPublicationBoosted(row: any) {
  return Boolean(row.is_boosted || (row.boost_days_left && row.boost_days_left > 0));
}

const basePath = (ispremium: boolean) =>
  ispremium ? "/mu/premium/publications" : "/mu/publications";

/** Row actions of the member's publication list, behind one "more" button. */
export default function PublicationAction({
  row,
  ispremium,
  canManage = true,
}: PublicationActionProps) {
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [responseModalOpen, setResponseModalOpen] = useState(false);

  const isRejected = row.status?.toLowerCase() === "rejected";
  const isBoosted = isPublicationBoosted(row);
  const canChange = canManage && !isRejected;
  const lockedHint = isRejected ? "Rejected by admin" : "Plan ended";
  const sourceUrl = row.website_url || row.attachment_url || null;

  return (
    <>
      <div className="flex justify-center px-2 py-3">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${row.title ?? "publication"}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-grayColor1 transition-colors outline-none hover:bg-gray-100 hover:text-headerColor focus-visible:ring-2 focus-visible:ring-primaryColor/30 data-[state=open]:bg-gray-100 data-[state=open]:text-headerColor"
            >
              <MoreVertical className="h-4.5 w-4.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-50 w-56 bg-white p-1 shadow-lg">
            <DropdownMenuItem className={itemClass} onSelect={() => setViewModalOpen(true)}>
              <Eye className="h-4 w-4" />
              View details
            </DropdownMenuItem>
            {isBoosted && (
              <DropdownMenuItem className={itemClass} onSelect={() => setResponseModalOpen(true)}>
                <BarChart3 className="h-4 w-4" />
                Boost performance
              </DropdownMenuItem>
            )}
            {canChange ? (
              <DropdownMenuItem asChild className={itemClass}>
                <Link href={`${basePath(ispremium)}/${row.id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  Edit publication
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled className={itemClass}>
                <Pencil className="h-4 w-4" />
                Edit publication
                <span className="ml-auto text-[11px] text-grayColor1">{lockedHint}</span>
              </DropdownMenuItem>
            )}
            {!isBoosted && canChange && (
              <DropdownMenuItem asChild className={itemClass}>
                <Link href={`${basePath(ispremium)}/${row.id}/boosting-plan`}>
                  <Zap className="h-4 w-4" />
                  Boost publication
                </Link>
              </DropdownMenuItem>
            )}
            {sourceUrl && (
              <DropdownMenuItem asChild className={itemClass}>
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  {row.website_url ? "Open source link" : "Open attachment"}
                </a>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={`${itemClass} text-red-600 focus:bg-red-50 focus:text-red-700 [&_svg]:text-red-600!`}
              onSelect={() => setDeleteModalOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete publication
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {deleteModalOpen && (
        <PublicationDeleteModal
          open={deleteModalOpen}
          setOpen={setDeleteModalOpen}
          publicationId={row.id}
        />
      )}

      {viewModalOpen && (
        <PublicationViewModal
          open={viewModalOpen}
          setOpen={setViewModalOpen}
          publicationId={row.id}
        />
      )}

      {responseModalOpen && (
        <PublicationBoostResponseModal
          open={responseModalOpen}
          setOpen={setResponseModalOpen}
          publication={row}
        />
      )}
    </>
  );
}

/** The "Promotion" cell: the live boost with its numbers, or the button to start one. */
export function PublicationBoostCell({
  row,
  ispremium,
  canManage = true,
}: PublicationActionProps) {
  const [responseModalOpen, setResponseModalOpen] = useState(false);
  const isRejected = row.status?.toLowerCase() === "rejected";

  if (isPublicationBoosted(row)) {
    const left =
      row.boost_remaining_text ||
      (row.boost_days_left ? `${row.boost_days_left} days left` : null);
    const impressions = Number(row.impressions_count ?? 0);
    const clicks = Number(row.clicks_count ?? 0);
    return (
      <>
        <button
          type="button"
          onClick={() => setResponseModalOpen(true)}
          title="See how the boost is doing"
          className="group mx-auto flex cursor-pointer flex-col items-center gap-1 rounded-lg px-2 py-2"
        >
          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-purple-700 transition-colors group-hover:bg-purple-100">
            <Zap className="h-3 w-3 fill-purple-600 text-purple-600" />
            Boosted
          </span>
          {left && <span className="text-[11px] whitespace-nowrap text-grayColor1">{left}</span>}
          <span className="text-[11px] whitespace-nowrap text-descriptionColor tabular-nums">
            {impressions.toLocaleString()} impr. · {clicks.toLocaleString()}{" "}
            {clicks === 1 ? "click" : "clicks"}
          </span>
        </button>
        {responseModalOpen && (
          <PublicationBoostResponseModal
            open={responseModalOpen}
            setOpen={setResponseModalOpen}
            publication={row}
          />
        )}
      </>
    );
  }

  if (isRejected || !canManage) {
    return (
      <div className="flex justify-center px-2 py-3">
        <span
          title={isRejected ? "Rejected publications cannot be boosted" : PLAN_ENDED_HINT}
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
        href={`${basePath(ispremium)}/${row.id}/boosting-plan`}
        title="Show this publication at the top of its network"
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-purple-200 bg-white px-3 text-xs font-semibold whitespace-nowrap text-purple-700 transition-colors hover:border-purple-300 hover:bg-purple-50 active:scale-95"
      >
        <Zap className="h-3.5 w-3.5 fill-purple-600 text-purple-600" />
        Boost
      </Link>
    </div>
  );
}

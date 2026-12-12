"use client";

import { Eye, Pencil, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import PublicationBoostResponseModal from "./PublicationBoostResponseModal";
import PublicationDeleteModal from "./PublicationDeleteModal";
import PublicationViewModal from "./PublicationViewModal";

interface PublicationActionProps {
  row: { id: string | number; [key: string]: any };
  ispremium: boolean;
  /** False once the member's plan has ended: view and delete only. */
  canManage?: boolean;
}

const PLAN_ENDED_HINT = "Your plan has ended: subscribe again to edit or boost";

export default function PublicationAction({
  row,
  ispremium,
  canManage = true,
}: PublicationActionProps) {
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [responseModalOpen, setResponseModalOpen] = useState(false);

  const isRejected = row.status?.toLowerCase() === "rejected";
  const isBoosted = Boolean(
    row.is_boosted || (row.boost_days_left && row.boost_days_left > 0)
  );

  return (
    <>
      <div className="flex items-center justify-end gap-1.5 px-1 whitespace-nowrap">
        {/* Boost Status / Boost CTA Button */}
        {isBoosted ? (
          <button
            type="button"
            onClick={() => setResponseModalOpen(true)}
            title={
              row.boost_remaining_text
                ? `Boosted (${row.boost_remaining_text}) — View Performance`
                : "View Boost Performance & Response"
            }
            className="h-8 px-2.5 rounded-lg border border-[#6b4dff] bg-[#6b4dff] text-white hover:bg-[#5a3de6] flex items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-white text-white shrink-0" />
            <span>Boosted</span>
          </button>
        ) : isRejected || !canManage ? (
          <button
            type="button"
            disabled
            title={
              isRejected
                ? "Rejected publications cannot be boosted"
                : PLAN_ENDED_HINT
            }
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center gap-1 text-xs font-semibold cursor-not-allowed shrink-0 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-300 shrink-0" />
            <span>Boost</span>
          </button>
        ) : (
          <Link
            href={
              ispremium
                ? `/mu/premium/publications/${row.id}/boosting-plan`
                : `/mu/publications/${row.id}/boosting-plan`
            }
            title="Boost Publication"
            className="h-8 px-2.5 rounded-lg border border-purple-200 bg-white text-purple-700 hover:bg-purple-50 hover:border-purple-300 flex items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer shrink-0 active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-purple-600 text-purple-600 shrink-0" />
            <span>Boost</span>
          </Link>
        )}

        {/* View Details Button */}
        <button
          type="button"
          onClick={() => setViewModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-primaryColor/40 hover:bg-primaryColor/5 text-descriptionColor hover:text-primaryColor transition-colors flex items-center justify-center cursor-pointer shrink-0"
          title="View Publication Details"
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Delete Button */}
        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-red-200 hover:bg-red-50 text-descriptionColor hover:text-red-600 transition-colors flex items-center justify-center cursor-pointer shrink-0"
          title="Delete Publication"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* Edit Button */}
        {isRejected || !canManage ? (
          <button
            type="button"
            disabled
            title={
              isRejected
                ? "Rejected by Admin — cannot be edited"
                : PLAN_ENDED_HINT
            }
            className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed flex items-center justify-center shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        ) : (
          <Link
            href={
              ispremium
                ? `/mu/premium/publications/${row.id}/edit`
                : `/mu/publications/${row.id}/edit`
            }
            className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-primaryColor/40 hover:bg-primaryColor/5 text-descriptionColor hover:text-primaryColor transition-colors flex items-center justify-center cursor-pointer shrink-0"
            title="Edit Publication"
          >
            <Pencil className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <PublicationDeleteModal
          open={deleteModalOpen}
          setOpen={setDeleteModalOpen}
          publicationId={row.id}
        />
      )}

      {/* View Details Modal */}
      {viewModalOpen && (
        <PublicationViewModal
          open={viewModalOpen}
          setOpen={setViewModalOpen}
          publicationId={row.id}
        />
      )}

      {/* Boost Campaign Response Modal */}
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

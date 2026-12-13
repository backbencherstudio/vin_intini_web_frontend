"use client";

import { Eye, Pencil, Trash2, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import AdvertisementDeleteModal from "./AdvertisementDeleteModal";

const PLAN_ENDED_HINT =
  "Boosting and editing need an active Industry Pro plan. Your product stays live.";
import AdvertismentViewModal from "./AdvertismentViewModal";

interface ProductActionProps {
  row: any;
  onSuccess?: () => void;
  className?: string;
}

export default function ProductAction({
  row,
  onSuccess,
  className,
}: ProductActionProps) {
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const isRejected = row.status?.toLowerCase() === "rejected";
  // After the Industry Pro plan ends the product stays live and can be viewed or deleted, not boosted or edited.
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const canManage =
    !userProfileData ||
    Boolean(userProfileData?.user?.role?.toLowerCase()?.includes("admin")) ||
    userProfileData?.subscription?.plan_type === "industry";
  const isBoosted = Boolean(
    row.is_boosted || (row.boost_days_left && row.boost_days_left > 0),
  );

  return (
    <>
      <div className={className || "flex items-center justify-end gap-1.5 px-1 whitespace-nowrap"}>
        {/* Boost Status / Boost CTA Button */}
        {isBoosted ? (
          <button
            type="button"
            onClick={() => setViewModalOpen(true)}
            title={
              row.boost_remaining_text
                ? `Boosted (${row.boost_remaining_text}) — View details & stats`
                : "Boosted — Click to view details"
            }
            className="h-8 px-2.5 rounded-lg border border-[#6b4dff] bg-[#6b4dff] text-white hover:bg-[#5a3de6] text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 shadow-2xs active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-white text-white shrink-0" />
            <span>Boosted</span>
          </button>
        ) : isRejected || !canManage ? (
          <button
            type="button"
            disabled
            title={isRejected ? "Rejected products cannot be boosted" : PLAN_ENDED_HINT}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 text-xs font-semibold flex items-center justify-center gap-1 cursor-not-allowed shrink-0 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-300 shrink-0" />
            <span>Boost</span>
          </button>
        ) : (
          <Link
            href={`/mu/products/${row.id}/boosting-plan`}
            title="Boost Product"
            className="h-8 px-2.5 rounded-lg border border-purple-200 bg-white text-purple-700 hover:bg-purple-50 hover:border-purple-300 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-purple-600 text-purple-600 shrink-0" />
            <span>Boost</span>
          </Link>
        )}

        {/* View Ad Button */}
        <button
          type="button"
          onClick={() => setViewModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-primaryColor/40 hover:bg-primaryColor/5 text-descriptionColor hover:text-primaryColor transition-colors flex items-center justify-center cursor-pointer shrink-0"
          title="View Product Details"
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Delete Ad Button */}
        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-red-200 hover:bg-red-50 text-descriptionColor hover:text-red-600 transition-colors flex items-center justify-center cursor-pointer shrink-0"
          title="Delete Product"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* Edit Ad Button */}
        {isRejected || !canManage ? (
          <button
            type="button"
            disabled
            title={isRejected ? "Rejected by Admin — cannot be edited or reactivated" : PLAN_ENDED_HINT}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed flex items-center justify-center shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        ) : (
          <Link
            href={`/mu/products/${row.id}/edit`}
            className="w-8 h-8 rounded-lg border border-borderColor/80 bg-white hover:border-primaryColor/40 hover:bg-primaryColor/5 text-descriptionColor hover:text-primaryColor transition-colors flex items-center justify-center cursor-pointer shrink-0"
            title="Edit Product"
          >
            <Pencil className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* View Modal */}
      {viewModalOpen && (
        <AdvertismentViewModal
          open={viewModalOpen}
          setOpen={setViewModalOpen}
          adId={row.id}
          is_owner={true}
        />
      )}

      {/* Delete Modal */}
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

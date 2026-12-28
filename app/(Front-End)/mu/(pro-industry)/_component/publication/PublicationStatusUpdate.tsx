"use client";

import CommonStatusDropdown from "@/components/reusable/CommonStatusDropdown";
import { usePublicationStatusUpdateMutation } from "@/feature/slice/jobs/publicationSlice";
import {
  PUBLICATION_STATUS_OPTIONS,
  getPublicationStatusLabel,
  normalizePublicationStatus,
} from "@/lib/publicationStatus";
import toast from "react-hot-toast";

export default function PublicationStatusUpdate({
  row,
  disabled = false,
  className,
}: {
  row: { id: string | number; status?: string };
  disabled?: boolean;
  className?: string;
}) {
  const [updateStatus, { isLoading: isUpdatingStatus }] =
    usePublicationStatusUpdateMutation();

  const status = normalizePublicationStatus(row.status);
  // A draft can be published from here, but "Draft" is not offered as a target.
  const options =
    status === "draft"
      ? [{ value: "draft", label: "Draft" }, ...PUBLICATION_STATUS_OPTIONS]
      : PUBLICATION_STATUS_OPTIONS;

  const handleStatusChange = async (newStatus: string) => {
    if (disabled || isUpdatingStatus || newStatus === status) return;

    try {
      const response = await updateStatus({
        id: row.id,
        status: newStatus,
      }).unwrap();
      toast.success(
        response?.message ||
          `Status updated to ${getPublicationStatusLabel(newStatus)}`,
      );
    } catch (error: any) {
      console.error("Publication status update error:", error);
      toast.error(
        error?.data?.message || "Failed to update publication status",
      );
    }
  };

  return (
    <div className={className || "flex justify-center px-2"}>
      <CommonStatusDropdown
        value={status}
        options={options}
        onChange={handleStatusChange}
        isLoading={isUpdatingStatus}
        disabled={disabled}
      />
    </div>
  );
}

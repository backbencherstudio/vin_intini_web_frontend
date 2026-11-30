"use client";

import { useGetMyProfileQuery } from "@/feature/slice/user/userSlice";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import ProfileSetupStepsGrid from "./ProfileSetupStepsGrid";
import type { SetupChecklistState } from "./setupGateEvents";

function ProfileSetupChecklist() {
  const { data, isLoading } = useGetMyProfileQuery("profile");
  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile);
  const setupChecklist: SetupChecklistState | undefined =
    profileData?.setup_checklist;

  const [isExpanded, setIsExpanded] = useState<boolean | null>(null);

  if (
    isLoading ||
    !isOwnProfile ||
    !setupChecklist ||
    setupChecklist.is_completed
  ) {
    return null;
  }

  const totalSteps = Number(setupChecklist.total_steps ?? 4);
  const completedCount = Number(setupChecklist.completed_count ?? 0);
  const progressPercent = Number(setupChecklist.progress_percent ?? 0);
  const showPanel = isExpanded !== null ? isExpanded : true;

  return (
    <section
      id="setup-checklist"
      className="rounded-xl border border-borderColor bg-white p-4 sm:p-6"
    >
      <button
        type="button"
        onClick={() => setIsExpanded(!showPanel)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-headerColor sm:text-lg">
              Setup your profile
            </h2>
            <span className="rounded-full border border-[#287F6E]/25 bg-[#EDF8F6] px-2.5 py-0.5 text-xs font-medium text-[#287F6E]">
              {completedCount}/{totalSteps} completed
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-[#287F6E] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-medium text-descriptionColor">
              {progressPercent}%
            </span>
          </div>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-descriptionColor transition-transform duration-200 ${
            showPanel ? "rotate-180" : ""
          }`}
        />
      </button>

      {showPanel && (
        <div className="mt-4">
          <ProfileSetupStepsGrid
            profileData={profileData}
            setupChecklist={setupChecklist}
          />
        </div>
      )}
    </section>
  );
}

export default ProfileSetupChecklist;

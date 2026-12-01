"use client";

import {
  useGetMyProfileQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import { ChevronDown } from "lucide-react";
import { useCallback, useState } from "react";
import ProfileSetupStepsGrid from "./ProfileSetupStepsGrid";
import type { SetupChecklistState } from "./setupGateEvents";

function ProfileSetupChecklist() {
  const { data, isLoading, refetch } = useGetMyProfileQuery("profile");
  const { refetch: refetchMe } = useGetUserProfileQuery("userProfile");
  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile);
  const setupChecklist: SetupChecklistState | undefined =
    profileData?.setup_checklist;

  const [isExpanded, setIsExpanded] = useState<boolean | null>(null);
  const [hasActiveSubDialog, setHasActiveSubDialog] = useState(false);

  const handleStepSaved = useCallback(() => {
    setIsExpanded(true);
    void refetch();
    void refetchMe();
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        document
          .getElementById("setup-checklist")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }, [refetch, refetchMe]);

  if (
    isLoading ||
    !isOwnProfile ||
    !setupChecklist ||
    (setupChecklist.is_completed && !hasActiveSubDialog)
  ) {
    return null;
  }

  const totalSteps = Number(setupChecklist.total_steps ?? 4);
  const completedCount = Number(setupChecklist.completed_count ?? 0);
  const remainingCount = Math.max(0, totalSteps - completedCount);
  const progressPercent = Number(setupChecklist.progress_percent ?? 0);
  const showPanel = isExpanded !== null ? isExpanded : true;

  return (
    <ProfileSetupStepsGrid
      profileData={profileData}
      setupChecklist={setupChecklist}
      onStepSaved={handleStepSaved}
      onActiveDialogChange={setHasActiveSubDialog}
      renderLayout={(stepsContent, dialogs) => (
        <>
          {!setupChecklist.is_completed && (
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
                      {remainingCount === 1
                        ? "Almost done — 1 step left"
                        : "Setup your profile"}
                    </h2>
                    <span className="rounded-full border border-primaryColor/25 bg-primaryColor/10 px-2.5 py-0.5 text-xs font-medium text-primaryColor">
                      {completedCount} of {totalSteps} done
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
                    {remainingCount === 1
                      ? "Complete the highlighted step below so everything on Mind Unite is ready for you to use."
                      : `Complete the ${remainingCount} highlighted steps below so everything on Mind Unite is ready for you to use.`}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-primaryColor transition-all duration-300"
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

              {showPanel && <div className="mt-4">{stepsContent}</div>}
            </section>
          )}
          {dialogs}
        </>
      )}
    />
  );
}

export default ProfileSetupChecklist;

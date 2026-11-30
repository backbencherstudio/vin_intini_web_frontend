"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import RootDialog from "@/components/reusable/RootDialog";
import {
  useGetMyProfileQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import { Lock } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import ProfileSetupStepsGrid, {
  type SetupProfileData,
} from "./ProfileSetupStepsGrid";
import {
  PROFILE_SETUP_REQUIRED_EVENT,
  type ProfileSetupRequiredDetail,
  type SetupChecklistState,
} from "./setupGateEvents";

/**
 * Global action-gate modal triggered whenever an incomplete profile attempts
 * a gated interactive action (or opens "Complete Setup" from the home nudge).
 */
function ProfileSetupGateModal() {
  const [open, setOpen] = useState(false);
  const [actionLabel, setActionLabel] = useState<string | undefined>();
  const [customMessage, setCustomMessage] = useState<string | undefined>();
  const sawIncompleteRef = useRef(false);

  const { data: userProfileData, refetch: refetchMe } =
    useGetUserProfileQuery("userProfile");

  const {
    data: myProfileResponse,
    isLoading: isLoadingMyProfile,
    isFetching: isFetchingMyProfile,
    isError: isMyProfileError,
    refetch: refetchMyProfile,
  } = useGetMyProfileQuery("profile", {
    skip: !open,
    refetchOnMountOrArgChange: true,
  });

  const meChecklist: SetupChecklistState | undefined =
    userProfileData?.setup_checklist;

  const fallbackProfileData = useMemo<SetupProfileData | undefined>(() => {
    if (!userProfileData) return undefined;

    return {
      id: userProfileData.user?.id,
      about: userProfileData.user?.profile?.about ?? "",
      profile_image_url: userProfileData.user?.profile_image_url ?? null,
      interests: Array.isArray(userProfileData.user?.profile?.interests)
        ? userProfileData.user.profile.interests
        : [],
      educations_count: Number(userProfileData.user?.educations_count ?? 0),
      notify_jobs: userProfileData.user?.profile?.notify_jobs ?? true,
      notify_publications:
        userProfileData.user?.profile?.notify_publications ?? true,
      notify_residency:
        userProfileData.user?.profile?.notify_residency ?? true,
      notify_offers: userProfileData.user?.profile?.notify_offers ?? true,
      setup_checklist: meChecklist,
    };
  }, [userProfileData, meChecklist]);

  const myProfileData: SetupProfileData | undefined = myProfileResponse?.data;
  const preferMeState =
    Boolean(meChecklist) &&
    (!myProfileData?.setup_checklist ||
      (isFetchingMyProfile &&
        meChecklist?.completed_count !==
          myProfileData.setup_checklist.completed_count));
  const setupChecklist: SetupChecklistState | undefined = preferMeState
    ? meChecklist
    : (myProfileData?.setup_checklist ?? meChecklist);
  const resolvedProfileData: SetupProfileData | undefined = preferMeState
    ? fallbackProfileData
    : (myProfileData ?? fallbackProfileData);

  const handleStepSaved = useCallback(() => {
    void refetchMe();
    if (open) {
      void refetchMyProfile();
    }
  }, [open, refetchMe, refetchMyProfile]);

  useEffect(() => {
    const handleGateTrigger = (event: Event) => {
      const customEvent = event as CustomEvent<ProfileSetupRequiredDetail>;
      setActionLabel(customEvent.detail?.actionLabel);
      setCustomMessage(customEvent.detail?.message);
      sawIncompleteRef.current = false;
      setOpen(true);
    };

    window.addEventListener(PROFILE_SETUP_REQUIRED_EVENT, handleGateTrigger);
    return () => {
      window.removeEventListener(
        PROFILE_SETUP_REQUIRED_EVENT,
        handleGateTrigger,
      );
    };
  }, []);

  useEffect(() => {
    if (!open || !setupChecklist) {
      return;
    }

    if (!setupChecklist.is_completed) {
      sawIncompleteRef.current = true;
      return;
    }

    if (sawIncompleteRef.current && setupChecklist.is_completed) {
      sawIncompleteRef.current = false;
      setOpen(false);
      toast.success("Profile setup complete! All features are now unlocked.");
    }
  }, [open, setupChecklist]);

  const completedCount = Number(setupChecklist?.completed_count ?? 0);
  const totalSteps = Number(setupChecklist?.total_steps ?? 4);
  const progressPercent = Number(setupChecklist?.progress_percent ?? 0);

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel="Complete your profile setup"
      className="max-w-[95vw] sm:max-w-2xl rounded-xl"
    >
      <div className="max-h-[88vh] overflow-y-auto p-4 sm:p-6">
        <div className="flex items-start gap-3 pr-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EDF8F6] text-[#287F6E]">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-headerColor sm:text-lg">
                {actionLabel
                  ? `Complete your profile to ${actionLabel}`
                  : "Complete your profile setup"}
              </h2>
              {setupChecklist && (
                <span className="rounded-full border border-[#287F6E]/25 bg-[#EDF8F6] px-2.5 py-0.5 text-xs font-medium text-[#287F6E]">
                  {completedCount}/{totalSteps} completed
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
              {customMessage ||
                "Finish the 4 quick steps below to unlock posting, connecting, messaging, and job applications on Mind Unite."}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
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

        <div className="mt-4">
          {setupChecklist ? (
            <ProfileSetupStepsGrid
              profileData={resolvedProfileData}
              setupChecklist={setupChecklist}
              onStepSaved={handleStepSaved}
            />
          ) : isMyProfileError ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <p className="text-xs text-descriptionColor sm:text-sm">
                Could not load setup checklist. Please try again.
              </p>
              <button
                type="button"
                onClick={handleStepSaved}
                className={`${BUTTON_STYLES.borderBtn} px-4! py-1.5! text-xs!`}
              >
                Retry
              </button>
            </div>
          ) : (
            isLoadingMyProfile && (
              <div className="flex items-center justify-center py-10">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-primaryColor border-t-transparent" />
              </div>
            )
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-borderColor pt-4">
          <Link
            href="/mu/profile"
            onClick={() => setOpen(false)}
            className="text-xs font-medium text-primaryColor no-underline transition-opacity hover:opacity-80 sm:text-sm"
          >
            Open My Profile Page
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`${BUTTON_STYLES.borderBtn} px-4! py-1.5! text-xs! sm:text-sm!`}
          >
            Close
          </button>
        </div>
      </div>
    </RootDialog>
  );
}

export default ProfileSetupGateModal;

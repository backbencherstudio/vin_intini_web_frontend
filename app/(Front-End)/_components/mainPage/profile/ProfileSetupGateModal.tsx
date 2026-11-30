"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import RootDialog from "@/components/reusable/RootDialog";
import {
  useGetMyProfileQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import { ListChecks } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  const [hasSubDialogOpen, setHasSubDialogOpen] = useState(false);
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
      setHasSubDialogOpen(false);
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
      setHasSubDialogOpen(false);
      setOpen(false);
      toast.success("Profile setup complete! All features are now unlocked.");
    }
  }, [open, setupChecklist]);

  const completedCount = Number(setupChecklist?.completed_count ?? 0);
  const totalSteps = Number(setupChecklist?.total_steps ?? 4);
  const remainingCount = Math.max(0, totalSteps - completedCount);
  const progressPercent = Number(setupChecklist?.progress_percent ?? 0);

  const modalTitle = actionLabel
    ? remainingCount === 1
      ? `1 quick step left to ${actionLabel}`
      : `${remainingCount} steps left to ${actionLabel}`
    : remainingCount === 1
      ? "Almost done — 1 step left"
      : "Complete your profile setup";

  const modalSubtitle =
    customMessage ||
    (remainingCount === 1
      ? "Complete the highlighted step below to unlock posting, connecting, messaging, and job applications."
      : `Complete the ${remainingCount} highlighted steps below to unlock posting, connecting, messaging, and job applications.`);

  if (!open) {
    return null;
  }

  const handleCloseChecklist = () => {
    setHasSubDialogOpen(false);
    setOpen(false);
  };

  const renderChecklistModal = (
    bodyContent: ReactNode,
    dialogsNode: ReactNode = null,
  ) => (
    <>
      <RootDialog
        open={open && !hasSubDialogOpen}
        setOpen={(nextOpen) => {
          if (!nextOpen && !hasSubDialogOpen) {
            handleCloseChecklist();
          }
        }}
        ariaLabel="Complete your profile setup"
        className="max-w-[95vw] sm:max-w-xl rounded-xl"
      >
        <div className="max-h-[88vh] overflow-y-auto p-4 sm:p-6">
          <div className="flex items-start gap-3 pr-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaryColor/10 text-primaryColor">
              <ListChecks className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-headerColor sm:text-lg">
                  {modalTitle}
                </h2>
                {setupChecklist && (
                  <span className="rounded-full border border-primaryColor/25 bg-primaryColor/10 px-2.5 py-0.5 text-xs font-medium text-primaryColor">
                    {completedCount} of {totalSteps} done
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
                {modalSubtitle}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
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

          <div className="mt-4">{bodyContent}</div>

          <div className="mt-5 flex items-center justify-end border-t border-borderColor pt-4">
            <button
              type="button"
              onClick={handleCloseChecklist}
              className={`${BUTTON_STYLES.borderBtn} px-4! py-1.5! text-xs! sm:text-sm!`}
            >
              I&apos;ll finish later
            </button>
          </div>
        </div>
      </RootDialog>
      {dialogsNode}
    </>
  );

  if (setupChecklist) {
    return (
      <ProfileSetupStepsGrid
        profileData={resolvedProfileData}
        setupChecklist={setupChecklist}
        onStepSaved={handleStepSaved}
        onActiveDialogChange={setHasSubDialogOpen}
        renderLayout={renderChecklistModal}
      />
    );
  }

  return renderChecklistModal(
    isMyProfileError ? (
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
    ) : isLoadingMyProfile ? (
      <div className="flex items-center justify-center py-10">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-primaryColor border-t-transparent" />
      </div>
    ) : null,
  );
}

export default ProfileSetupGateModal;

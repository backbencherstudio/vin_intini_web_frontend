"use client";

import { useGetStudyQuery } from "@/feature/slice/user/studySlice";
import { useProfileImageUpdateMutation } from "@/feature/slice/user/userSlice";
import { EducationType } from "@/lib/type";
import {
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  GraduationCap,
  type LucideIcon,
  Sparkles,
  UserPen,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import SetupEducationForm from "./Education/SetupEducationForm";
import ProfileAboutUpdateForm from "./ProfileAboutUpdateForm";
import {
  ProfileAlertsDialog,
  ProfileInterestsDialog,
} from "./ProfileDialogs";
import type { SetupChecklistState } from "./setupGateEvents";

export type SetupProfileData = {
  id?: number;
  about?: string | null;
  profile_image_url?: string | null;
  interests?: string[];
  educations?: EducationType[];
  educations_count?: number;
  notify_jobs?: boolean;
  notify_publications?: boolean;
  notify_residency?: boolean;
  notify_offers?: boolean;
  setup_checklist?: SetupChecklistState;
};

type ProfileSetupStepsGridProps = {
  profileData?: SetupProfileData | null;
  setupChecklist: SetupChecklistState;
  onStepSaved?: () => void;
  onActiveDialogChange?: (hasActiveDialog: boolean) => void;
  renderLayout?: (stepsContent: ReactNode, dialogs: ReactNode) => ReactNode;
};

type SetupStepItem = {
  key: string;
  title: string;
  description: string;
  completedSummary: string;
  completed: boolean;
  icon: LucideIcon;
  pendingActions: ReactNode;
  completedActions?: ReactNode;
};

const PRIMARY_CTA_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primaryColor px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primaryColor/90 disabled:cursor-not-allowed disabled:opacity-60";

const SUBTLE_EDIT_LINK_CLASS =
  "cursor-pointer text-xs font-medium text-primaryColor transition-colors hover:text-primaryColor/80 hover:underline";

/**
 * Shared 4-step interactive checklist cards and nested setup modals.
 * Separates pending steps (with clear primary CTAs) from completed steps to avoid clutter.
 */
function ProfileSetupStepsGrid({
  profileData,
  setupChecklist,
  onStepSaved,
  onActiveDialogChange,
  renderLayout,
}: ProfileSetupStepsGridProps) {
  const [uploadPhoto, { isLoading: isUploadingPhoto }] =
    useProfileImageUpdateMutation();

  const [openEducation, setOpenEducationState] = useState(false);
  const [openAboutEdit, setOpenAboutEditState] = useState(false);
  const [openInterestsDialog, setOpenInterestsDialogState] = useState(false);
  const [openAlertsDialog, setOpenAlertsDialogState] = useState(false);

  const setOpenEducation = (nextOpen: boolean) => {
    setOpenEducationState(nextOpen);
    onActiveDialogChange?.(nextOpen);
  };

  const setOpenAboutEdit = (nextOpen: boolean) => {
    setOpenAboutEditState(nextOpen);
    onActiveDialogChange?.(nextOpen);
  };

  const setOpenInterestsDialog = (nextOpen: boolean) => {
    setOpenInterestsDialogState(nextOpen);
    onActiveDialogChange?.(nextOpen);
  };

  const setOpenAlertsDialog = (nextOpen: boolean) => {
    setOpenAlertsDialogState(nextOpen);
    onActiveDialogChange?.(nextOpen);
  };

  useEffect(() => {
    return () => {
      onActiveDialogChange?.(false);
    };
  }, [onActiveDialogChange]);

  const photoInputRef = useRef<HTMLInputElement>(null);

  const currentInterests: string[] = Array.isArray(profileData?.interests)
    ? profileData.interests.filter(Boolean)
    : [];

  const hasEducation = Boolean(setupChecklist.has_education);
  const hasInterests = Boolean(setupChecklist.has_interests);
  const hasPhoto = Boolean(setupChecklist.has_photo);
  const hasBio = Boolean(setupChecklist.has_bio);
  const hasProfileEssentials = Boolean(setupChecklist.has_profile_essentials);
  const hasAlertsReviewed = Boolean(setupChecklist.has_alerts_reviewed);
  const profileEducations = Array.isArray(profileData?.educations)
    ? profileData.educations
    : [];
  const { data: studyListResponse, isLoading: isLoadingStudy } =
    useGetStudyQuery(undefined, {
      skip: !hasEducation || profileEducations.length > 0,
    });
  const studyEducations: EducationType[] = Array.isArray(
    studyListResponse?.data,
  )
    ? studyListResponse.data
    : [];
  const primaryEducation = profileEducations[0] ?? studyEducations[0];
  const educationCount = profileEducations.length
    ? profileEducations.length
    : studyEducations.length ||
      Number(profileData?.educations_count ?? (hasEducation ? 1 : 0));

  const missingProfileParts = [
    !hasPhoto ? "profile photo" : null,
    !hasBio ? "short bio" : null,
  ].filter(Boolean);

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast.error("Please select a JPG, PNG, GIF, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("profile_image", file);
      await uploadPhoto(formData).unwrap();
      onStepSaved?.();
      toast.success("Profile photo updated!");
    } catch {
      toast.error("Failed to upload profile photo.");
    }
  };

  const steps: SetupStepItem[] = [
    {
      key: "education",
      title: "Education Background",
      description: "Add your degree, field of study, and institution.",
      completedSummary: `${educationCount} education ${educationCount === 1 ? "entry" : "entries"} added`,
      completed: hasEducation,
      icon: GraduationCap,
      pendingActions: (
        <button
          type="button"
          onClick={() => setOpenEducation(true)}
          className={PRIMARY_CTA_CLASS}
        >
          Add Education
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ),
      completedActions: (
        <button
          type="button"
          disabled={isLoadingStudy && !primaryEducation}
          onClick={() => setOpenEducation(true)}
          className={`${SUBTLE_EDIT_LINK_CLASS} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Edit
        </button>
      ),
    },
    {
      key: "interests",
      title: "Brain Health Interests",
      description:
        "Choose Psychology, Neuroscience, or Research focus areas.",
      completedSummary: `${currentInterests.length} focus ${currentInterests.length === 1 ? "area" : "areas"} selected`,
      completed: hasInterests,
      icon: Sparkles,
      pendingActions: (
        <button
          type="button"
          onClick={() => setOpenInterestsDialog(true)}
          className={PRIMARY_CTA_CLASS}
        >
          Select Interests
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ),
      completedActions: (
        <button
          type="button"
          onClick={() => setOpenInterestsDialog(true)}
          className={SUBTLE_EDIT_LINK_CLASS}
        >
          Edit
        </button>
      ),
    },
    {
      key: "profile_essentials",
      title: "Profile Photo & Bio",
      description: `Add your ${missingProfileParts.join(" and ")} so others can recognize you.`,
      completedSummary: "Profile photo and bio are set",
      completed: hasProfileEssentials,
      icon: UserPen,
      pendingActions: (
        <div className="flex flex-wrap items-center gap-2">
          {!hasPhoto && (
            <button
              type="button"
              disabled={isUploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
              className={PRIMARY_CTA_CLASS}
            >
              <Camera className="h-3.5 w-3.5" />
              {isUploadingPhoto ? "Uploading..." : "Upload Photo"}
            </button>
          )}
          {!hasBio && (
            <button
              type="button"
              onClick={() => setOpenAboutEdit(true)}
              className={PRIMARY_CTA_CLASS}
            >
              Add Bio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
      completedActions: (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isUploadingPhoto}
            onClick={() => photoInputRef.current?.click()}
            className={SUBTLE_EDIT_LINK_CLASS}
          >
            {isUploadingPhoto ? "Uploading..." : "Photo"}
          </button>
          <span className="text-gray-300">|</span>
          <button
            type="button"
            onClick={() => setOpenAboutEdit(true)}
            className={SUBTLE_EDIT_LINK_CLASS}
          >
            Bio
          </button>
        </div>
      ),
    },
    {
      key: "alerts",
      title: "Alert Preferences",
      description:
        "Choose which job, publication, and research alerts you want.",
      completedSummary: "Alert preferences reviewed",
      completed: hasAlertsReviewed,
      icon: Bell,
      pendingActions: (
        <button
          type="button"
          onClick={() => setOpenAlertsDialog(true)}
          className={PRIMARY_CTA_CLASS}
        >
          Review Alerts
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      ),
      completedActions: (
        <button
          type="button"
          onClick={() => setOpenAlertsDialog(true)}
          className={SUBTLE_EDIT_LINK_CLASS}
        >
          Edit
        </button>
      ),
    },
  ];

  const pendingSteps = steps.filter((step) => !step.completed);
  const completedSteps = steps.filter((step) => step.completed);

  const stepsContent = (
    <div className="space-y-4">
      {/* Highlighted remaining steps */}
      {pendingSteps.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold tracking-wide text-amber-800 uppercase">
            {pendingSteps.length === 1
              ? "Action Needed (1 Step Left)"
              : `To Do (${pendingSteps.length} Steps Left)`}
          </p>
          <div className="space-y-2.5">
            {pendingSteps.map((step) => {
              const StepIcon = step.icon;
              return (
                <div
                  key={step.key}
                  className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50/45 p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <StepIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-headerColor">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-descriptionColor">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  <div className="pl-12 sm:shrink-0 sm:pl-0">
                    {step.pendingActions}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quiet, compact summary of completed steps */}
      {completedSteps.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold tracking-wide text-primaryColor uppercase">
            Completed ({completedSteps.length})
          </p>
          <div className="space-y-1.5">
            {completedSteps.map((step) => (
              <div
                key={step.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-primaryColor/25 bg-primaryColor/5 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primaryColor" />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-headerColor sm:text-sm">
                      {step.title}
                    </span>
                    <span className="hidden text-xs text-descriptionColor sm:inline">
                      {" "}
                      · {step.completedSummary}
                    </span>
                  </div>
                </div>
                <div className="shrink-0">{step.completedActions}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const dialogs = (
    <>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {openEducation && (!hasEducation || Boolean(primaryEducation)) && (
        <SetupEducationForm
          open={openEducation}
          setOpen={setOpenEducation}
          initialValues={hasEducation ? primaryEducation : undefined}
          onSaved={onStepSaved}
        />
      )}

      {openAboutEdit && (
        <ProfileAboutUpdateForm
          open={openAboutEdit}
          setOpen={setOpenAboutEdit}
          initialAbout={profileData?.about || ""}
          onSaved={onStepSaved}
        />
      )}

      {openInterestsDialog && (
        <ProfileInterestsDialog
          open={openInterestsDialog}
          setOpen={setOpenInterestsDialog}
          initialInterests={currentInterests}
          onSaved={onStepSaved}
        />
      )}

      {openAlertsDialog && (
        <ProfileAlertsDialog
          open={openAlertsDialog}
          setOpen={setOpenAlertsDialog}
          initialAlerts={{
            notify_jobs: profileData?.notify_jobs ?? true,
            notify_publications: profileData?.notify_publications ?? true,
            notify_residency: profileData?.notify_residency ?? true,
            notify_offers: profileData?.notify_offers ?? true,
          }}
          onSaved={onStepSaved}
        />
      )}
    </>
  );

  if (renderLayout) {
    return <>{renderLayout(stepsContent, dialogs)}</>;
  }

  return (
    <>
      {stepsContent}
      {dialogs}
    </>
  );
}

export default ProfileSetupStepsGrid;

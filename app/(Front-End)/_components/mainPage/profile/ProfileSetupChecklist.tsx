"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import {
  useGetMyProfileQuery,
  useProfileImageUpdateMutation,
} from "@/feature/slice/user/userSlice";
import {
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  Circle,
  GraduationCap,
  Sparkles,
  UserPen,
} from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import ProfileEducationForm from "./Education/ProfileEducationForm";
import ProfileAboutUpdateForm from "./ProfileAboutUpdateForm";
import {
  ProfileAlertsDialog,
  ProfileInterestsDialog,
} from "./ProfileDialogs";
import ProfileUpdateForm from "./ProfileUpdateForm";

function ProfileSetupChecklist() {
  const { data, isLoading } = useGetMyProfileQuery("profile");
  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile);

  const [uploadPhoto, { isLoading: isUploadingPhoto }] =
    useProfileImageUpdateMutation();

  const [openEducation, setOpenEducation] = useState(false);
  const [openProfileEdit, setOpenProfileEdit] = useState(false);
  const [openAboutEdit, setOpenAboutEdit] = useState(false);
  const [openInterestsDialog, setOpenInterestsDialog] = useState(false);
  const [openAlertsDialog, setOpenAlertsDialog] = useState(false);
  const [alertsReviewed, setAlertsReviewed] = useState(false);
  const [isExpanded, setIsExpanded] = useState<boolean | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);

  if (isLoading || !isOwnProfile) {
    return null;
  }

  const currentInterests: string[] = Array.isArray(profileData?.interests)
    ? profileData.interests.filter(Boolean)
    : [];

  const hasEducation =
    Array.isArray(profileData?.educations) && profileData.educations.length > 0;
  const hasInterests = currentInterests.length > 0;
  const hasPhoto = Boolean(profileData?.profile_image_url);
  const hasBio = Boolean(profileData?.about?.trim());
  const hasProfileEssentials = hasPhoto && hasBio;
  const hasStoredAlertsReview =
    typeof window !== "undefined" &&
    Boolean(
      profileData?.id &&
        window.localStorage.getItem(`mu_alerts_reviewed_${profileData.id}`),
    );
  const hasAlertsReviewed = alertsReviewed || hasStoredAlertsReview;

  const totalSteps = 4;
  const completedCount = [
    hasEducation,
    hasInterests,
    hasProfileEssentials,
    hasAlertsReviewed,
  ].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / totalSteps) * 100);
  const allComplete = completedCount === totalSteps;
  const showPanel = isExpanded !== null ? isExpanded : !allComplete;

  if (allComplete) {
    return null;
  }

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
      toast.success("Profile photo updated!");
    } catch {
      toast.error("Failed to upload profile photo.");
    }
  };

  const missingProfileParts = [
    !hasPhoto ? "photo" : null,
    !hasBio ? "bio" : null,
  ].filter(Boolean);

  return (
    <section className="rounded-xl border border-borderColor bg-white p-4 sm:p-6">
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
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* 1. Education (formerly Onboarding Step 4) */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
              hasEducation
                ? "border-[#287F6E]/40 bg-[#EDF8F6]/70"
                : "border-borderColor/80 bg-[#FCFCFD]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                {hasEducation ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                    <GraduationCap className="h-4 w-4 shrink-0 text-primaryColor" />
                    Education Background
                  </p>
                  <p className="mt-0.5 text-xs text-descriptionColor">
                    {hasEducation
                      ? `${profileData.educations.length} education entry added.`
                      : "Add your degree, field of study, and institution."}
                  </p>
                </div>
              </div>
              {hasEducation && (
                <span className="shrink-0 rounded-full bg-[#287F6E] px-2 py-0.5 text-[11px] font-medium text-white">
                  Completed
                </span>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setOpenEducation(true)}
                className={`${BUTTON_STYLES.borderBtn} px-3! py-1.5! text-xs!`}
              >
                {hasEducation ? "Add Another Education" : "Add Education"}
              </button>
            </div>
          </div>

          {/* 2. Fields of Interest (formerly Onboarding Step 5) */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
              hasInterests
                ? "border-[#287F6E]/40 bg-[#EDF8F6]/70"
                : "border-borderColor/80 bg-[#FCFCFD]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                {hasInterests ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                    <Sparkles className="h-4 w-4 shrink-0 text-primaryColor" />
                    Brain Health Interests
                  </p>
                  <p className="mt-0.5 text-xs text-descriptionColor">
                    {hasInterests
                      ? `${currentInterests.length} field(s) of interest selected.`
                      : "Choose Psychology, Neuroscience, or Research focus areas."}
                  </p>
                </div>
              </div>
              {hasInterests && (
                <span className="shrink-0 rounded-full bg-[#287F6E] px-2 py-0.5 text-[11px] font-medium text-white">
                  Completed
                </span>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setOpenInterestsDialog(true)}
                className={`${BUTTON_STYLES.borderBtn} px-3! py-1.5! text-xs!`}
              >
                {hasInterests ? "Edit Interests" : "Select Interests"}
              </button>
            </div>
          </div>

          {/* 3. Profile Photo & Bio (formerly Onboarding Step 6) */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
              hasProfileEssentials
                ? "border-[#287F6E]/40 bg-[#EDF8F6]/70"
                : "border-borderColor/80 bg-[#FCFCFD]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                {hasProfileEssentials ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                    <UserPen className="h-4 w-4 shrink-0 text-primaryColor" />
                    Profile Photo & Bio
                  </p>
                  <p className="mt-0.5 text-xs text-descriptionColor">
                    {hasProfileEssentials
                      ? "Your profile photo and bio are set."
                      : `Still missing: ${missingProfileParts.join(", ")}.`}
                  </p>
                </div>
              </div>
              {hasProfileEssentials && (
                <span className="shrink-0 rounded-full bg-[#287F6E] px-2 py-0.5 text-[11px] font-medium text-white">
                  Completed
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-1 px-3! py-1.5! text-xs!`}
              >
                <Camera className="h-3.5 w-3.5" />
                {isUploadingPhoto
                  ? "Uploading..."
                  : hasPhoto
                    ? "Change Photo"
                    : "Upload Photo"}
              </button>
              <button
                type="button"
                onClick={() => setOpenAboutEdit(true)}
                className={`${BUTTON_STYLES.borderBtn} px-3! py-1.5! text-xs!`}
              >
                {hasBio ? "Edit Bio" : "Add Bio"}
              </button>
              <button
                type="button"
                onClick={() => setOpenProfileEdit(true)}
                className={`${BUTTON_STYLES.borderBtn} px-3! py-1.5! text-xs!`}
              >
                Edit Details
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>
          </div>

          {/* 4. Alert Preferences (formerly Onboarding Step 7) */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
              hasAlertsReviewed
                ? "border-[#287F6E]/40 bg-[#EDF8F6]/70"
                : "border-borderColor/80 bg-[#FCFCFD]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                {hasAlertsReviewed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                    <Bell className="h-4 w-4 shrink-0 text-primaryColor" />
                    Alert Preferences
                  </p>
                  <p className="mt-0.5 text-xs text-descriptionColor">
                    {hasAlertsReviewed
                      ? "Alert preferences reviewed."
                      : "Review email alerts and research updates."}
                  </p>
                </div>
              </div>
              {hasAlertsReviewed && (
                <span className="shrink-0 rounded-full bg-[#287F6E] px-2 py-0.5 text-[11px] font-medium text-white">
                  Completed
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOpenAlertsDialog(true)}
                className={`${BUTTON_STYLES.borderBtn} px-3! py-1.5! text-xs!`}
              >
                Configure Alerts
              </button>
            </div>
          </div>
        </div>
      )}

      {openEducation && (
        <ProfileEducationForm
          open={openEducation}
          setOpen={setOpenEducation}
        />
      )}

      {openProfileEdit && (
        <ProfileUpdateForm
          open={openProfileEdit}
          setOpen={setOpenProfileEdit}
          profileData={profileData}
        />
      )}

      {openAboutEdit && (
        <ProfileAboutUpdateForm
          open={openAboutEdit}
          setOpen={setOpenAboutEdit}
          initialAbout={profileData?.about || ""}
        />
      )}

      {openInterestsDialog && (
        <ProfileInterestsDialog
          open={openInterestsDialog}
          setOpen={setOpenInterestsDialog}
          initialInterests={currentInterests}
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
          onSaved={() => {
            if (typeof window !== "undefined" && profileData?.id) {
              window.localStorage.setItem(
                `mu_alerts_reviewed_${profileData.id}`,
                "1",
              );
            }
            setAlertsReviewed(true);
          }}
        />
      )}
    </section>
  );
}

export default ProfileSetupChecklist;

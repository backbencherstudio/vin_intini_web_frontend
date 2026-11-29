"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import RootDialog from "@/components/reusable/RootDialog";
import { Switch } from "@/components/ui/switch";
import {
  useGetMyProfileQuery,
  useProfileAboutUpdateMutation,
  useProfileImageUpdateMutation,
} from "@/feature/slice/user/userSlice";
import {
  BRAIN_HEALTH_INTEREST_OPTIONS,
  PROFILE_ALERT_PREFERENCES,
} from "@/lib/onboardingConstants";
import {
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  Circle,
  GraduationCap,
  Search,
  Sparkles,
  UserPen,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import ProfileEducationForm from "./Education/ProfileEducationForm";
import ProfileAboutUpdateForm from "./ProfileAboutUpdateForm";
import ProfileUpdateForm from "./ProfileUpdateForm";

type AlertState = {
  notify_jobs: boolean;
  notify_publications: boolean;
  notify_residency: boolean;
  notify_offers: boolean;
};

function ProfileSetupChecklist() {
  const { data, isLoading } = useGetMyProfileQuery("profile");
  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile);

  const [updateProfile, { isLoading: isSaving }] =
    useProfileAboutUpdateMutation();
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

  const currentInterests: string[] = Array.isArray(profileData?.interests)
    ? profileData.interests.filter(Boolean)
    : [];

  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [interestSearch, setInterestSearch] = useState("");

  const [alertPrefs, setAlertPrefs] = useState<AlertState>({
    notify_jobs: true,
    notify_publications: true,
    notify_residency: true,
    notify_offers: true,
  });

  if (isLoading || !isOwnProfile) {
    return null;
  }

  const handleOpenInterestsDialog = () => {
    setSelectedInterests(currentInterests);
    setInterestSearch("");
    setOpenInterestsDialog(true);
  };

  const handleOpenAlertsDialog = () => {
    setAlertPrefs({
      notify_jobs: profileData?.notify_jobs ?? true,
      notify_publications: profileData?.notify_publications ?? true,
      notify_residency: profileData?.notify_residency ?? true,
      notify_offers: profileData?.notify_offers ?? true,
    });
    setOpenAlertsDialog(true);
  };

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
  const hasAlertsOrGroups =
    alertsReviewed ||
    hasStoredAlertsReview ||
    (profileData?.groups_count ?? 0) > 0;

  const totalChecklistSteps = 4;
  const completedCount = [
    hasEducation,
    hasInterests,
    hasProfileEssentials,
    hasAlertsOrGroups,
  ].filter(Boolean).length;
  const allCoreComplete = completedCount === totalChecklistSteps;
  const showPanel = isExpanded !== null ? isExpanded : !allCoreComplete;

  const filteredInterests = BRAIN_HEALTH_INTEREST_OPTIONS.filter((item) =>
    item.toLowerCase().includes(interestSearch.trim().toLowerCase()),
  );

  const toggleInterest = (topic: string) => {
    setSelectedInterests((prev) =>
      prev.includes(topic)
        ? prev.filter((item) => item !== topic)
        : [...prev, topic],
    );
  };

  const handleSaveInterests = async () => {
    try {
      await updateProfile({ interests: selectedInterests }).unwrap();
      toast.success("Fields of interest updated!");
      setOpenInterestsDialog(false);
    } catch {
      toast.error("Failed to update interests. Please try again.");
    }
  };

  const handleSaveAlerts = async () => {
    try {
      await updateProfile(alertPrefs).unwrap();
      if (typeof window !== "undefined" && profileData?.id) {
        window.localStorage.setItem(
          `mu_alerts_reviewed_${profileData.id}`,
          "1",
        );
      }
      setAlertsReviewed(true);
      toast.success("Notification preferences saved!");
      setOpenAlertsDialog(false);
    } catch {
      toast.error("Failed to update preferences. Please try again.");
    }
  };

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
    <section className="rounded-xl border border-borderColor bg-white p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setIsExpanded(!showPanel)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-headerColor sm:text-lg">
              {allCoreComplete
                ? "Profile Setup & Preferences"
                : "Complete Your Profile Setup"}
            </h2>
            <span className="rounded-full border border-[#287F6E]/25 bg-[#EDF8F6] px-2.5 py-0.5 text-xs font-medium text-[#287F6E]">
              {completedCount}/{totalChecklistSteps} completed
            </span>
          </div>
          <p className="mt-0.5 text-xs text-descriptionColor sm:text-sm">
            Add your education, brain health interests, photo, bio, and alert
            preferences anytime.
          </p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-descriptionColor transition-transform duration-200 ${
            showPanel ? "rotate-180" : ""
          }`}
        />
      </button>

      {showPanel && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* 1. Education (formerly Onboarding Step 4) */}
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-borderColor/80 bg-[#FCFCFD] p-3.5">
            <div className="flex items-start gap-2.5">
              {hasEducation ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                  <GraduationCap className="h-4 w-4 text-primaryColor" />
                  Education Background
                </p>
                <p className="mt-0.5 text-xs text-descriptionColor">
                  {hasEducation
                    ? `${profileData.educations.length} education entry added.`
                    : "Add your degree, field of study, and institution."}
                </p>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setOpenEducation(true)}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-3! py-1.5! text-xs!`}
              >
                {hasEducation ? "Add Another Education" : "Add Education"}
              </button>
            </div>
          </div>

          {/* 2. Fields of Interest (formerly Onboarding Step 5) */}
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-borderColor/80 bg-[#FCFCFD] p-3.5">
            <div className="flex items-start gap-2.5">
              {hasInterests ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                  <Sparkles className="h-4 w-4 text-primaryColor" />
                  Brain Health Interests
                </p>
                <p className="mt-0.5 text-xs text-descriptionColor">
                  {hasInterests
                    ? `${currentInterests.length} field(s) of interest selected.`
                    : "Choose Psychology, Neuroscience, or Research focus areas."}
                </p>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={handleOpenInterestsDialog}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-3! py-1.5! text-xs!`}
              >
                {hasInterests ? "Edit Interests" : "Select Interests"}
              </button>
            </div>
          </div>

          {/* 3. Headline, Photo & Bio (formerly Onboarding Step 6) */}
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-borderColor/80 bg-[#FCFCFD] p-3.5">
            <div className="flex items-start gap-2.5">
              {hasProfileEssentials ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                  <UserPen className="h-4 w-4 text-primaryColor" />
                  Profile Photo & Bio
                </p>
                <p className="mt-0.5 text-xs text-descriptionColor">
                  {hasProfileEssentials
                    ? "Your profile photo and bio are set."
                    : `Still missing: ${missingProfileParts.join(", ")}.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className={`${BUTTON_STYLES.borderBtn} inline-flex cursor-pointer items-center gap-1 px-3! py-1.5! text-xs!`}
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
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-3! py-1.5! text-xs!`}
              >
                {hasBio ? "Edit Bio" : "Add Bio"}
              </button>
              <button
                type="button"
                onClick={() => setOpenProfileEdit(true)}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-3! py-1.5! text-xs!`}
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

          {/* 4. Alerts & Groups (formerly Onboarding Step 7) */}
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-borderColor/80 bg-[#FCFCFD] p-3.5">
            <div className="flex items-start gap-2.5">
              {hasAlertsOrGroups ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287F6E]" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-headerColor">
                  <Bell className="h-4 w-4 text-primaryColor" />
                  Alert Preferences & Groups
                </p>
                <p className="mt-0.5 text-xs text-descriptionColor">
                  {hasAlertsOrGroups
                    ? "Alert preferences reviewed or groups joined."
                    : "Review email alerts and explore recommended groups."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleOpenAlertsDialog}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-3! py-1.5! text-xs!`}
              >
                Configure Alerts
              </button>
              <Link
                href="/mu/my-network/groups"
                className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-1 px-3! py-1.5! text-xs!`}
              >
                <Users className="h-3.5 w-3.5" />
                Explore Groups
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Dialog: Add Education */}
      {openEducation && (
        <ProfileEducationForm
          open={openEducation}
          setOpen={setOpenEducation}
        />
      )}

      {/* Dialog: Edit Headline & Profile Details */}
      {openProfileEdit && (
        <ProfileUpdateForm
          open={openProfileEdit}
          setOpen={setOpenProfileEdit}
          profileData={profileData}
        />
      )}

      {/* Dialog: Edit About / Bio */}
      {openAboutEdit && (
        <ProfileAboutUpdateForm
          open={openAboutEdit}
          setOpen={setOpenAboutEdit}
          initialAbout={profileData?.about || ""}
        />
      )}

      {/* Dialog: Fields of Interest */}
      <RootDialog
        open={openInterestsDialog}
        setOpen={setOpenInterestsDialog}
        className="sm:max-w-170 rounded-xl"
      >
        <div className="flex max-h-[85vh] flex-col p-5">
          <h3 className="text-xl font-semibold text-headerColor">
            Brain Health Fields of Interest
          </h3>
          <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
            Select all fields that match your academic, clinical, or research
            interests.
          </p>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-descriptionColor/60" />
            <input
              type="text"
              value={interestSearch}
              onChange={(e) => setInterestSearch(e.target.value)}
              placeholder="Search fields (e.g. Neuroscience, Psychiatry)..."
              className="w-full rounded-lg border border-borderColor py-2 pl-9 pr-3 text-sm outline-none focus:border-primaryColor"
            />
          </div>

          <div className="mt-4 flex flex-1 flex-wrap gap-2 overflow-y-auto py-1">
            {filteredInterests.map((topic) => {
              const selected = selectedInterests.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleInterest(topic)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                    selected
                      ? "border-buttonColor bg-buttonColor/12 text-headerColor ring-1 ring-buttonColor/30"
                      : "border-borderColor bg-white text-descriptionColor hover:border-primaryColor/40"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-borderColor pt-4">
            <span className="text-xs text-descriptionColor">
              {selectedInterests.length} selected
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpenInterestsDialog(false)}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-4! py-2! text-sm!`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveInterests}
                className={`${BUTTON_STYLES.primary} cursor-pointer px-4! py-2! text-sm!`}
              >
                {isSaving ? "Saving..." : "Save Interests"}
              </button>
            </div>
          </div>
        </div>
      </RootDialog>

      {/* Dialog: Notification Alerts */}
      <RootDialog
        open={openAlertsDialog}
        setOpen={setOpenAlertsDialog}
        className="sm:max-w-145 rounded-xl"
      >
        <div className="p-5">
          <h3 className="text-xl font-semibold text-headerColor">
            Onboarding Alert Preferences
          </h3>
          <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
            Choose which MindUnite updates you would like to receive.
          </p>

          <div className="mt-4 divide-y divide-borderColor/70">
            {PROFILE_ALERT_PREFERENCES.map((pref) => (
              <div
                key={pref.key}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-headerColor">
                    {pref.label}
                  </p>
                  <p className="text-xs text-descriptionColor">
                    {pref.description}
                  </p>
                </div>
                <Switch
                  checked={alertPrefs[pref.key]}
                  onCheckedChange={(checked) =>
                    setAlertPrefs((prev) => ({ ...prev, [pref.key]: checked }))
                  }
                  aria-label={pref.label}
                />
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-borderColor pt-4">
            <Link
              href="/mu/settings/notifications"
              className="text-xs font-medium text-primaryColor hover:underline"
            >
              Open full notification settings
            </Link>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpenAlertsDialog(false)}
                className={`${BUTTON_STYLES.borderBtn} cursor-pointer px-4! py-2! text-sm!`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveAlerts}
                className={`${BUTTON_STYLES.primary} cursor-pointer px-4! py-2! text-sm!`}
              >
                {isSaving ? "Saving..." : "Save Alerts"}
              </button>
            </div>
          </div>
        </div>
      </RootDialog>
    </section>
  );
}

export default ProfileSetupChecklist;

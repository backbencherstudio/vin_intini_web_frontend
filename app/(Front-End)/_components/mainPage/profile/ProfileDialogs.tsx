"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import CreatableSelectField from "@/components/reusable/InputFiled/CreatableSelectField";
import RootDialog from "@/components/reusable/RootDialog";
import { Switch } from "@/components/ui/switch";
import { useGetSkillSuggestionsQuery } from "@/feature/slice/user/experienceSlice";
import { useProfileAboutUpdateMutation } from "@/feature/slice/user/userSlice";
import {
  BRAIN_HEALTH_INTEREST_OPTIONS,
  PROFILE_ALERT_PREFERENCES,
  PROFILE_ROLE_CARDS,
  type ProfileRoleIconKey,
} from "@/lib/onboardingConstants";
import {
  ClinicalIcon,
  EmailIcon,
  IndustryIcon,
  PremiumIcon,
  ProfessionalIcon,
  ProgramIcon,
  PublicationIcon,
  ResearcherIcon,
  StudentIcon,
} from "@/public/svgIcons/Icons";
import { Search } from "lucide-react";
import type { ComponentType } from "react";
import { useState } from "react";
import toast from "react-hot-toast";

const ROLE_ICON_MAP: Record<
  ProfileRoleIconKey,
  ComponentType<{ className?: string }>
> = {
  student: StudentIcon,
  professional: ProfessionalIcon,
  researcher: ResearcherIcon,
  clinical: ClinicalIcon,
  industry: IndustryIcon,
};

const ALERT_ICON_MAP: Record<
  "notify_jobs" | "notify_publications" | "notify_residency" | "notify_offers",
  ComponentType<{ className?: string }>
> = {
  notify_jobs: EmailIcon,
  notify_publications: PublicationIcon,
  notify_residency: ProgramIcon,
  notify_offers: PremiumIcon,
};

export type AlertState = {
  notify_jobs: boolean;
  notify_publications: boolean;
  notify_residency: boolean;
  notify_offers: boolean;
};

export function ProfileInterestsDialog({
  open,
  setOpen,
  initialInterests,
  onSaved,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialInterests: string[];
  onSaved?: () => void;
}) {
  const [selected, setSelected] = useState<string[]>(initialInterests);
  const [search, setSearch] = useState("");
  const [updateProfile, { isLoading }] = useProfileAboutUpdateMutation();

  const filtered = BRAIN_HEALTH_INTEREST_OPTIONS.filter((item) =>
    item.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const toggle = (topic: string) => {
    setSelected((prev) =>
      prev.includes(topic)
        ? prev.filter((item) => item !== topic)
        : [...prev, topic],
    );
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error("Please select at least one interest.");
      return;
    }

    try {
      await updateProfile({ interests: selected }).unwrap();
      onSaved?.();
      toast.success("Fields of interest updated!");
      setOpen(false);
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message;
      toast.error(msg || "Failed to update interests. Please try again.");
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel="Brain Health Fields of Interest"
      className="max-w-[95vw] sm:max-w-170 rounded-xl"
    >
      <div className="flex max-h-[85vh] flex-col p-4 sm:p-5">
        <h3 className="pr-6 text-lg font-semibold text-headerColor sm:text-xl">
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fields (e.g. Neuroscience, Psychiatry)..."
            className="w-full rounded-lg border border-borderColor py-2 pl-9 pr-3 text-sm outline-none focus:border-primaryColor"
          />
        </div>

        <div className="mt-4 flex flex-1 flex-wrap gap-2 overflow-y-auto py-1">
          {filtered.map((topic) => {
            const isSelected = selected.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                onClick={() => toggle(topic)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm ${
                  isSelected
                    ? "border-buttonColor bg-buttonColor/12 text-headerColor ring-1 ring-buttonColor/30"
                    : "border-borderColor bg-white text-descriptionColor hover:border-primaryColor/40"
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-borderColor pt-4">
          <span
            className={`text-xs ${
              selected.length === 0
                ? "font-medium text-redColor"
                : "text-descriptionColor"
            }`}
          >
            {selected.length === 0
              ? "0 selected — select at least 1 interest"
              : `${selected.length} selected`}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`${BUTTON_STYLES.borderBtn} px-4! py-2! text-xs! sm:text-sm!`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading || selected.length === 0}
              onClick={handleSave}
              className={`${BUTTON_STYLES.primary} px-4! py-2! text-xs! sm:text-sm! disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isLoading ? "Saving..." : "Save Interests"}
            </button>
          </div>
        </div>
      </div>
    </RootDialog>
  );
}

export function ProfileRolesDialog({
  open,
  setOpen,
  initialRoles,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialRoles: string[];
}) {
  const [selected, setSelected] = useState<string[]>(initialRoles);
  const [updateProfile, { isLoading }] = useProfileAboutUpdateMutation();

  const toggle = (role: string) => {
    setSelected((prev) =>
      prev.includes(role)
        ? prev.filter((item) => item !== role)
        : [...prev, role],
    );
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      toast.error("Please select at least one role.");
      return;
    }
    try {
      await updateProfile({ profession: selected }).unwrap();
      toast.success("Professional roles updated!");
      setOpen(false);
    } catch {
      toast.error("Failed to update roles. Please try again.");
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel="Professional Roles"
      className="max-w-[95vw] sm:max-w-2xl rounded-xl"
    >
      <div className="flex max-h-[85vh] flex-col p-4 sm:p-5">
        <h3 className="pr-6 text-lg font-semibold text-headerColor sm:text-xl">
          Professional Roles
        </h3>
        <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
          Select all roles that apply.
        </p>

        <div className="mt-4 grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto py-1 sm:grid-cols-2">
          {PROFILE_ROLE_CARDS.map((option) => {
            const isSelected = selected.includes(option.title);
            const Icon = ROLE_ICON_MAP[option.icon];
            return (
              <button
                key={option.title}
                type="button"
                onClick={() => toggle(option.title)}
                className={`flex w-full cursor-pointer flex-col justify-start rounded-lg border p-4 text-left transition-colors hover:shadow-md ${
                  isSelected
                    ? "border-buttonColor bg-buttonColor/8! ring-2 ring-buttonColor/20"
                    : "border-borderColor bg-white"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primaryColor/10">
                    <Icon className="h-5 w-5 text-primaryColor" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold leading-[140%] text-headerColor">
                      {option.title}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-descriptionColor sm:text-sm">
                      {option.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-borderColor pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`${BUTTON_STYLES.borderBtn} px-4! py-2! text-xs! sm:text-sm!`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading || selected.length === 0}
            onClick={handleSave}
            className={`${BUTTON_STYLES.primary} px-4! py-2! text-xs! sm:text-sm!`}
          >
            {isLoading ? "Saving..." : "Save Roles"}
          </button>
        </div>
      </div>
    </RootDialog>
  );
}

export function ProfileAlertsDialog({
  open,
  setOpen,
  initialAlerts,
  onSaved,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialAlerts: AlertState;
  onSaved?: () => void;
}) {
  const [alertPrefs, setAlertPrefs] = useState<AlertState>(initialAlerts);
  const [updateProfile, { isLoading }] = useProfileAboutUpdateMutation();

  const handleSave = async () => {
    try {
      await updateProfile(alertPrefs).unwrap();
      onSaved?.();
      toast.success("Notification preferences saved!");
      setOpen(false);
    } catch {
      toast.error("Failed to update preferences. Please try again.");
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel="Onboarding Alert Preferences"
      className="max-w-[95vw] sm:max-w-145 rounded-xl"
    >
      <div className="p-4 sm:p-5">
        <h3 className="pr-6 text-lg font-semibold text-headerColor sm:text-xl">
          Alert Preferences
        </h3>
        <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
          Choose which Mind Unite email and research alerts you want to receive.
        </p>

        <div className="mt-4 divide-y divide-borderColor/70">
          {PROFILE_ALERT_PREFERENCES.map((pref) => {
            const Icon = ALERT_ICON_MAP[pref.key];
            return (
              <div
                key={pref.key}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-descriptionColor" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-headerColor">
                      {pref.label}
                    </p>
                    <p className="text-xs text-descriptionColor">
                      {pref.description}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={alertPrefs[pref.key]}
                  onCheckedChange={(checked) =>
                    setAlertPrefs((prev) => ({ ...prev, [pref.key]: checked }))
                  }
                  aria-label={pref.label}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-borderColor pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`${BUTTON_STYLES.borderBtn} px-4! py-2! text-xs! sm:text-sm!`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleSave}
            className={`${BUTTON_STYLES.primary} px-4! py-2! text-xs! sm:text-sm!`}
          >
            {isLoading ? "Saving..." : "Save Alerts"}
          </button>
        </div>
      </div>
    </RootDialog>
  );
}

export function ProfileSkillsDialog({
  open,
  setOpen,
  initialSkills,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialSkills: string[];
}) {
  const [selectedSkills, setSelectedSkills] = useState<string[]>(initialSkills);
  const { data: skillsData } = useGetSkillSuggestionsQuery("skill-suggestions");
  const [updateProfile, { isLoading }] = useProfileAboutUpdateMutation();

  const handleSave = async () => {
    try {
      await updateProfile({ skills: selectedSkills }).unwrap();
      toast.success("Skills updated successfully!");
      setOpen(false);
    } catch {
      toast.error("Failed to update skills. Please try again.");
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel="Manage Skills"
      className="max-w-[95vw] sm:max-w-140 rounded-xl overflow-visible!"
    >
      <div className="p-4 sm:p-5">
        <h3 className="pr-6 text-lg font-semibold text-headerColor sm:text-xl">
          Skills
        </h3>
        <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
          Add or update up to 5 top skills on your profile.
        </p>

        <div className="mt-4">
          <CreatableSelectField
            isMulti
            allowCustomInput
            maxCount={5}
            values={selectedSkills}
            onChangeValues={setSelectedSkills}
            options={
              skillsData?.data?.map((skill: { name: string }) => ({
                value: skill.name,
                label: skill.name,
              })) || []
            }
            placeholder="Type or select skills (max 5)..."
            className="w-full"
          />
          <p className="mt-2 text-xs text-descriptionColor">
            {selectedSkills.length}/5 skills selected
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-borderColor pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`${BUTTON_STYLES.borderBtn} px-4! py-2! text-xs! sm:text-sm!`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleSave}
            className={`${BUTTON_STYLES.primary} px-4! py-2! text-xs! sm:text-sm!`}
          >
            {isLoading ? "Saving..." : "Save Skills"}
          </button>
        </div>
      </div>
    </RootDialog>
  );
}

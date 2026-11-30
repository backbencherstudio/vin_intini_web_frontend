export type SetupChecklistState = {
  has_education: boolean;
  has_interests: boolean;
  has_photo: boolean;
  has_bio: boolean;
  has_profile_essentials: boolean;
  has_alerts_reviewed: boolean;
  completed_count: number;
  total_steps: number;
  progress_percent: number;
  is_completed: boolean;
};

export const PROFILE_SETUP_REQUIRED_EVENT = "mu:profile-setup-required";

export type ProfileSetupRequiredDetail = {
  actionLabel?: string;
  message?: string;
};

export function triggerProfileSetupGate(
  detail: ProfileSetupRequiredDetail = {},
): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<ProfileSetupRequiredDetail>(PROFILE_SETUP_REQUIRED_EVENT, {
      detail,
    }),
  );
}

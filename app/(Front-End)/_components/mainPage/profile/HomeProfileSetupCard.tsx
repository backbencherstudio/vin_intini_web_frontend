"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import {
  type SetupChecklistState,
  triggerProfileSetupGate,
} from "./setupGateEvents";

function HomeProfileSetupCard() {
  const { data, isLoading } = useGetUserProfileQuery("userProfile");
  const setupChecklist: SetupChecklistState | undefined = data?.setup_checklist;

  if (isLoading || !setupChecklist || setupChecklist.is_completed) {
    return null;
  }

  const remainingItems = [
    !setupChecklist.has_education ? "Education" : null,
    !setupChecklist.has_interests ? "Interests" : null,
    !setupChecklist.has_profile_essentials ? "Photo & Bio" : null,
    !setupChecklist.has_alerts_reviewed ? "Alert Preferences" : null,
  ].filter(Boolean);

  return (
    <section className="rounded-xl border border-[#287F6E]/30 bg-[#EDF8F6]/80 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#287F6E]" />
            <h2 className="text-sm font-semibold text-headerColor sm:text-base">
              Finish setting up your profile
            </h2>
            <span className="rounded-full bg-[#287F6E] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {setupChecklist.completed_count}/{setupChecklist.total_steps}{" "}
              completed
            </span>
          </div>
          <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
            Complete your remaining steps to unlock posting, connecting,
            messaging, and job applications.
          </p>
          {remainingItems.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {remainingItems.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded-full border border-[#287F6E]/25 bg-white px-2.5 py-0.5 text-[11px] font-medium text-headerColor"
                >
                  <CheckCircle2 className="h-3 w-3 text-[#287F6E]/60" />
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => triggerProfileSetupGate()}
            className={`${BUTTON_STYLES.primary} inline-flex items-center gap-1.5 px-3.5! py-2! text-xs!`}
          >
            Complete Setup
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white">
          <div
            className="h-full rounded-full bg-[#287F6E] transition-all duration-300"
            style={{ width: `${setupChecklist.progress_percent}%` }}
          />
        </div>
        <span className="shrink-0 text-xs font-semibold text-[#287F6E]">
          {setupChecklist.progress_percent}%
        </span>
      </div>
    </section>
  );
}

export default HomeProfileSetupCard;

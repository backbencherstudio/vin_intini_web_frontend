"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import MainNavbar from "./mainPage/MainNavbar";
import ProfileSetupGateModal from "./mainPage/profile/ProfileSetupGateModal";
import {
  type SetupChecklistState,
  triggerProfileSetupGate,
} from "./mainPage/profile/setupGateEvents";
import MainFooter from "@/components/reusable/MainFooter";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { clearToken, getToken } from "@/lib/token";
import Link from "next/link";

export default function RootProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { data: userProfile, isLoading, isFetching, isError, error } =
    useGetUserProfileQuery("userProfile");

  const isOnboardingIncomplete =
    Boolean(userProfile) && userProfile?.is_onboarding === false;

  useEffect(() => {
    let active = true;

    const verifyAuth = async () => {
      const token = await getToken();
      if (!active) return;

      if (!token) {
        await clearToken();
        window.location.replace("/login");
        return;
      }

      if (isError && (error as any)?.status === 401) {
        await clearToken();
        window.location.replace("/login");
        return;
      }

      if (
        (!isFetching && isOnboardingIncomplete) ||
        (isError &&
          (error as any)?.status === 403 &&
          String((error as any)?.data?.message || "").includes(
            "Profile setup required",
          ))
      ) {
        window.location.replace("/onboarding");
      }
    };

    verifyAuth();

    return () => {
      active = false;
    };
  }, [pathname, isError, error, isFetching, isOnboardingIncomplete]);

  const noContainerRoutes = ["/mu/about-us"];

  const shouldUseContainer = !noContainerRoutes.includes(pathname);

  if (isLoading || (isFetching && isOnboardingIncomplete) || isOnboardingIncomplete) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primaryColor border-t-transparent" />
      </div>
    );
  }

  const setupChecklist: SetupChecklistState | undefined =
    userProfile?.setup_checklist;
  const showGlobalSetupBanner =
    Boolean(setupChecklist) &&
    !setupChecklist?.is_completed &&
    pathname !== "/mu/profile" &&
    pathname !== "/mu/home";

  return (
    <div className="min-h-screen">
      <MainNavbar />

      {showGlobalSetupBanner && setupChecklist && (
        <div className="border-b border-[#287F6E]/25 bg-[#EDF8F6] px-4 py-2.5">
          <div className="container flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2 text-headerColor">
              <span className="rounded-full bg-[#287F6E] px-2 py-0.5 text-[11px] font-semibold text-white">
                {setupChecklist.completed_count}/{setupChecklist.total_steps}
              </span>
              <span>
                Your profile setup is {setupChecklist.progress_percent}% complete.
                Finish it to unlock posting, connecting, messaging, and job
                applications.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => triggerProfileSetupGate()}
                className="cursor-pointer rounded-md bg-[#287F6E] px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                Finish Setup
              </button>
              <Link
                href="/mu/profile"
                className="text-xs font-medium text-[#287F6E] hover:underline"
              >
                Open Profile
              </Link>
            </div>
          </div>
        </div>
      )}

      {shouldUseContainer ? (
        <div className="container h-full w-full">{children}</div>
      ) : (
        children
      )}

      <ProfileSetupGateModal />
      <MainFooter />
    </div>
  );
}

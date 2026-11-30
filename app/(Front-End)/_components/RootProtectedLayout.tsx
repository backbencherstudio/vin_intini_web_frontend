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

  const setupChecklist: SetupChecklistState | undefined =
    userProfile?.setup_checklist;

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      isLoading ||
      isOnboardingIncomplete ||
      pathname !== "/mu/home" ||
      !setupChecklist ||
      setupChecklist.is_completed
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("setup") === "welcome") {
      params.delete("setup");
      const nextSearch = params.toString();
      const nextUrl = nextSearch ? `${pathname}?${nextSearch}` : pathname;
      window.history.replaceState({}, "", nextUrl);
      triggerProfileSetupGate({
        message:
          "Please finish setting up your profile for your customized information feed and to unlock all Mind Unite features.",
      });
    }
  }, [isLoading, isOnboardingIncomplete, pathname, setupChecklist]);

  if (isLoading || (isFetching && isOnboardingIncomplete) || isOnboardingIncomplete) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primaryColor border-t-transparent" />
      </div>
    );
  }

  const showGlobalSetupBanner =
    Boolean(setupChecklist) && !setupChecklist?.is_completed;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 left-0 z-99 w-full">
        <MainNavbar />

        {showGlobalSetupBanner && setupChecklist && (
          <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 shadow-xs">
            <div className="container flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-2 text-amber-950">
                <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {setupChecklist.completed_count}/{setupChecklist.total_steps}
                </span>
                <span>
                  {setupChecklist.completed_count === 0
                    ? "Finish setting up your profile so everything on Mind Unite is ready for you to use."
                    : setupChecklist.total_steps -
                          setupChecklist.completed_count ===
                        1
                      ? "Almost done! Complete 1 last step to get full access to Mind Unite."
                      : `Your profile setup is ${setupChecklist.progress_percent}% complete — finish the rest to access all Mind Unite features.`}
                </span>
              </div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => triggerProfileSetupGate()}
                  className="cursor-pointer rounded-md bg-amber-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
                >
                  Finish Setup
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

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

"use client";

import { CheckCircle2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import MainNavbar from "./mainPage/MainNavbar";
import PlanIntentBanner from "./mainPage/PlanIntentBanner";
import ProfileSetupGateModal from "./mainPage/profile/ProfileSetupGateModal";
import {
  type SetupChecklistState,
  triggerProfileSetupGate,
} from "./mainPage/profile/setupGateEvents";
import Loading from "@/components/reusable/Loader";
import MainFooter from "@/components/reusable/MainFooter";
import { DIALOG_LOCK_CHANGE_EVENT } from "@/components/reusable/RootDialog";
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
  const hasChecklistData = Boolean(setupChecklist);
  const isChecklistCompleted = Boolean(setupChecklist?.is_completed);
  const [prevChecklistCompleted, setPrevChecklistCompleted] = useState<
    boolean | null
  >(null);
  const [showCompletionCongrats, setShowCompletionCongrats] = useState(false);
  const [isAnyDialogOpen, setIsAnyDialogOpen] = useState(false);

  if (hasChecklistData && prevChecklistCompleted !== isChecklistCompleted) {
    setPrevChecklistCompleted(isChecklistCompleted);
    if (prevChecklistCompleted === false && isChecklistCompleted) {
      setShowCompletionCongrats(true);
    } else if (!isChecklistCompleted && showCompletionCongrats) {
      setShowCompletionCongrats(false);
    }
  }

  useEffect(() => {
    const handleDialogLockChange = (event: Event) => {
      const openCount = (event as CustomEvent<{ openCount?: number }>).detail
        ?.openCount;
      setIsAnyDialogOpen(Number(openCount ?? 0) > 0);
    };

    window.addEventListener(DIALOG_LOCK_CHANGE_EVENT, handleDialogLockChange);
    return () => {
      window.removeEventListener(
        DIALOG_LOCK_CHANGE_EVENT,
        handleDialogLockChange,
      );
    };
  }, []);

  useEffect(() => {
    if (!showCompletionCongrats || isAnyDialogOpen) return;

    const timerId = window.setTimeout(() => {
      setShowCompletionCongrats(false);
    }, 8000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [showCompletionCongrats, isAnyDialogOpen]);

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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
        <Loading />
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
                  Your profile setup is {setupChecklist.progress_percent}%
                  complete. Please finish the setup process for a tailored Mind
                  Unite experience.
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

        {!showGlobalSetupBanner &&
          showCompletionCongrats &&
          !isAnyDialogOpen &&
          setupChecklist?.is_completed && (
            <div className="border-b border-emerald-300 bg-emerald-50 px-4 py-2.5 shadow-xs">
              <div className="container flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center gap-2 text-emerald-950">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {setupChecklist.completed_count}/
                    {setupChecklist.total_steps}
                  </span>
                  <span className="font-medium">
                    Congratulations! Your profile setup is complete – your Mind
                    Unite platform is now tailored for your use.
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss congratulations message"
                  onClick={() => setShowCompletionCongrats(false)}
                  className="cursor-pointer rounded-md p-1 text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

        <PlanIntentBanner
          ready={Boolean(userProfile) && !showGlobalSetupBanner}
          isSubscribed={Boolean(userProfile?.subscription?.is_subscribed)}
          onSubscriptionPage={pathname.startsWith("/mu/subscription")}
        />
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

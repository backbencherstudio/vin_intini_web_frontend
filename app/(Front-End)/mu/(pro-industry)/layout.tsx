"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Breadcrumb from "../../_components/Breadcrumb";
import ProIndustrySidebar from "./_component/ProIndustrySidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isLoading, isError } = useGetUserProfileQuery("Profile");

  // Determine user authorization for Industry Pro dashboard
  const hasCompany = Boolean(
    data?.industry?.has_company ||
      data?.industry?.company?.id ||
      data?.industry?.company
  );
  const isIndustryPlan =
    data?.subscription?.plan_type === "industry" ||
    data?.subscription?.type === "industry";
  const isAdmin = Boolean(
    data?.user?.role?.toLowerCase()?.includes("admin") ||
      data?.user?.role?.toLowerCase()?.includes("super-admin")
  );
  const isIndustryUser = hasCompany || isIndustryPlan || isAdmin;

  const isPremium =
    data?.subscription?.plan_type === "premium" ||
    Boolean(data?.subscription?.is_subscribed);

  useEffect(() => {
    if (isLoading) return;

    if (!data || isError) {
      router.replace("/mu/home");
      return;
    }

    if (!isIndustryUser) {
      // If a Premium user visits publication routes under (pro-industry),
      // seamlessly redirect them to their dedicated /mu/premium/publications pages
      if (pathname.startsWith("/mu/publications")) {
        if (isPremium) {
          if (pathname.includes("/boosting-plan")) {
            const matches = pathname.match(
              /\/mu\/publications\/([^/]+)\/boosting-plan/
            );
            const pubId = matches ? matches[1] : "";
            router.replace(
              pubId
                ? `/mu/premium/publications/${pubId}/boosting-plan`
                : "/mu/premium/publications"
            );
          } else if (pathname.includes("/create")) {
            router.replace("/mu/premium/publications/create");
          } else if (pathname.includes("/edit")) {
            const matches = pathname.match(
              /\/mu\/publications\/([^/]+)\/edit/
            );
            const pubId = matches ? matches[1] : "";
            router.replace(
              pubId
                ? `/mu/premium/publications/${pubId}/edit`
                : "/mu/premium/publications"
            );
          } else {
            router.replace("/mu/premium/publications");
          }
          return;
        } else if (Number(data?.my_publications_count ?? 0) > 0) {
          // A Premium plan that ended: their publications stay viewable (read-only list).
          router.replace("/mu/premium/publications");
          return;
        } else {
          toast.error("Industry Pro access required.");
          router.replace("/mu/home");
          return;
        }
      }

      // Any other Industry Pro dashboard route (/mu/products, /mu/advertisment, /mu/industry-profile, etc.)
      toast.error("Access restricted: Industry Pro account required.");
      router.replace("/mu/home");
    }
  }, [isLoading, isError, data, isIndustryUser, isPremium, pathname, router]);

  // Loading skeleton while verifying access
  if (isLoading) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primaryColor" />
        <span className="text-sm text-descriptionColor font-medium">
          Verifying Industry Pro access...
        </span>
      </div>
    );
  }

  // Prevent any flash of unauthorized content
  if (!isIndustryUser) {
    return null;
  }

  const isIndustryMessageRoute = pathname.startsWith("/mu/industry-message");

  // A company owner whose Industry Pro plan has ended keeps the dashboard: everything they made
  // stays live, and they can still view, pause, close and delete it. Posting and editing need the plan.
  const hasAnyPlan = Boolean(data?.subscription?.is_subscribed);
  const planLapsed = !isAdmin && !isIndustryPlan;
  const needsIndustryPlan =
    pathname === "/mu/post-job-position" ||
    /^\/mu\/job-listing\/[^/]+\/edit/.test(pathname) ||
    pathname === "/mu/products/create-products" ||
    /^\/mu\/products\/[^/]+\/(edit|boosting-plan)/.test(pathname);
  // Publications are a Premium feature as well, so either plan is enough.
  const needsAnyPlan =
    pathname === "/mu/publications/create" ||
    /^\/mu\/publications\/[^/]+\/(edit|boosting-plan)/.test(pathname);
  const isBlockedByPlan =
    !isAdmin && ((needsIndustryPlan && !isIndustryPlan) || (needsAnyPlan && !hasAnyPlan));

  return (
    <div>
      <div className={isIndustryMessageRoute ? "hidden md:block" : undefined}>
        <Breadcrumb />
      </div>
      <div
        className={`lg:grid lg:grid-cols-8 xl:grid-cols-10 gap-6 ${
          isIndustryMessageRoute
            ? "pb-2 md:pb-10 mb-0 md:mb-10"
            : "sm:pb-8 pb-6 md:pb-10 mb-10"
        }`}
      >
        <div className="hidden lg:block col-span-2 lg:sticky lg:top-25 lg:overflow-y-auto self-start">
          <ProIndustrySidebar />
        </div>
        <div className="xl:col-span-8 lg:border-l lg:pl-6 border-[#D2D2D5] lg:col-span-6 col-span-12 min-w-0">
          {/* The publications page has its own plan-ended notice. */}
          {planLapsed && !isIndustryMessageRoute && !isBlockedByPlan && !pathname.startsWith("/mu/publications") && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-amber-800">
                You don&apos;t have an active Industry Pro plan. Your jobs,
                products and publications stay live for everyone, and you can
                still close, pause or delete them. Renew to post, boost or
                make changes.
              </p>
              <Link
                href="/mu/subscription?plan_type=industry"
                className="shrink-0 rounded-full bg-primaryColor px-4 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap"
              >
                Renew Industry Pro
              </Link>
            </div>
          )}
          {isBlockedByPlan ? (
            <div className="max-w-xl mx-auto py-16 px-4 text-center">
              <p className="text-lg font-semibold text-headerColor mb-2">
                {needsAnyPlan ? "A plan is needed for this" : "Industry Pro is needed for this"}
              </p>
              <p className="text-sm text-descriptionColor mb-6">
                {needsAnyPlan
                  ? "Publishing, editing and boosting publications is part of Premium and Industry Pro. Your existing publications stay live."
                  : "Posting, editing and boosting jobs and products is part of Industry Pro. Everything you already posted stays live for everyone."}
              </p>
              <Link
                href={needsAnyPlan ? "/mu/subscription" : "/mu/subscription?plan_type=industry"}
                className="inline-block rounded-full bg-primaryColor px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                See plans
              </Link>
            </div>
          ) : (
            <div>{children}</div>
          )}
        </div>
      </div>
    </div>
  );
}

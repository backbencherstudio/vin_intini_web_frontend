"use client";

import { jobsMenuItems } from "@/components/reusable/Allmenus";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { LineChartIcon } from "@/public/svgIcons/Icons";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SubscriptionCard from "../../../(subscription)/_component/SubscriptionCard";

function JobsLeftSidebar({ onItemClick }: { onItemClick?: () => void }) {
  const pathname = usePathname();
  const { data: userProfileData } = useGetUserProfileQuery("");

  const isActive = (href: string): boolean => {
    if (href === "/mu/jobs") {
      return pathname === "/mu/jobs";
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="flex flex-col justify-between min-h-130 h-full">
      {/* Top Navigation */}
      <div>
        <h3 className="text-lg border-b border-borderColor min-h-[66px] pb-3 flex items-center font-semibold text-headerColor">
          Jobs
        </h3>

        <div className="mt-4 space-y-1">
          {jobsMenuItems.map((item) => (
            <Link
              key={item.slug}
              href={item.slug}
              onClick={onItemClick}
              className={`flex items-center gap-3 p-2 text-sm rounded-md transition ${
                isActive(item.slug)
                  ? "text-headerColor bg-lightGreenColor font-medium"
                  : "text-grayColor1 hover:text-headerColor hover:bg-gray-50"
              }`}
            >
              {item.icon && <item.icon className="w-4.5 h-4.5" />}
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom Common Navigation */}
      {/* Industry Pro members post jobs and, since 2026-12-28, apply to them too: both links. */}
      <div className="pt-6 mt-auto space-y-3">
        <Link
          href={`/mu/jobs/my-applications`}
          onClick={onItemClick}
          className={`flex items-center gap-3 p-2 text-sm rounded-md transition ${
            isActive(`/mu/jobs/my-applications`)
              ? "text-headerColor bg-lightGreenColor font-medium"
              : "text-grayColor1 hover:text-headerColor hover:bg-gray-50"
          }`}
        >
          <LineChartIcon className="w-4.5 h-4.5" />
          My Applications
        </Link>
        {userProfileData?.subscription?.plan_type === "industry" && (
          <Link
            href={`/mu/post-job-position`}
            onClick={onItemClick}
            className={`flex w-fit items-center gap-2 whitespace-nowrap rounded-lg bg-primaryColor px-3 py-2 text-sm font-medium text-whiteColor transition hover:bg-primaryColor/90 ${
              isActive(`/mu/post-job-position`) ? "ring-2 ring-primaryColor/20" : ""
            }`}
          >
            <PlusIcon className="w-4.5 h-4.5" />
            Post a New Job Position
          </Link>
        )}
      </div>
      <div className="pt-6 mt-auto ">
        <SubscriptionCard />
      </div>
    </div>
  );
}

export default JobsLeftSidebar;

"use client";

import { useGetIndustryUnreadMessagesCountQuery } from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { getProIndustryMenuItems } from "@/components/reusable/Allmenus";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import SubscriptionCard from "../../(subscription)/_component/SubscriptionCard";
import ProIndustrySetting from "./ProIndustrySetting";

function ProIndustrySidebar({ onItemClick }: { onItemClick?: () => void }) {
  const pathname = usePathname();
  const [isMobile, setOpenMobile] = useState(false);
  const { data, isLoading, isError } = useGetUserProfileQuery("Profile");
  const hasCompany = Boolean(
    data?.industry?.has_company || data?.industry?.company?.id,
  );
  const { data: industryUnreadData } = useGetIndustryUnreadMessagesCountQuery(
    { mode: "industry" },
    { skip: !hasCompany },
  );
  const industryUnreadCount = Number(
    industryUnreadData?.data?.unread_conversation_count ?? 0,
  );

  const menuItems = getProIndustryMenuItems(data?.industry?.company?.id);

  const handleLinkClick = () => {
    onItemClick?.();
    if (isMobile) setOpenMobile(false);
  };

  const isActive = (href: string): boolean => {
    if (href === "/mu/my-network/my-connection") {
      return pathname === "/mu/my-network/my-connection";
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="flex flex-col justify-between min-h-[calc(100vh-170px)] h-full">
      {/* Top Navigation */}
      <div>
        <h3 className="text-lg border-b py-3 border-[#D2D2D5] font-semibold text-headerColor">
          Industry Pro Dashboard
        </h3>

        <div className="mt-4 space-y-1">
          {menuItems.map((item) => (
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
              <span className="flex-1">{item.label}</span>
              {item.slug === "/mu/industry-message" &&
                industryUnreadCount > 0 && (
                  <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-redColor px-1.5 text-[11px] font-semibold text-whiteColor">
                    {industryUnreadCount > 99 ? "99+" : industryUnreadCount}
                  </span>
                )}
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom Common Navigation */}
      <div className="pt-6  ">
        <ProIndustrySetting
          onItemClick={onItemClick}
          companyId={data?.industry?.company?.id}
        />
      </div>
      <div className="pt-6">
        <SubscriptionCard />
      </div>
    </div>
  );
}

export default ProIndustrySidebar;

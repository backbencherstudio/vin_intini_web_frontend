"use client";

import { PencileIcon, SettingIcon } from "@/public/svgIcons/Icons";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

interface BottomNavProps {
  onItemClick?: () => void;
  companyId?: string | number | null;
}

export default function ProIndustrySetting({
  onItemClick,
  companyId,
}: BottomNavProps) {
  const pathname = usePathname();
  const editCompanySlug = companyId
    ? `/mu/create-company-page/${companyId}`
    : "/mu/create-company-page";

  const settingsItems = [
    {
      label: "Edit Industry",
      slug: editCompanySlug,
      matchPrefix: "/mu/create-company-page",
      icon: PencileIcon,
    },
  ];

  const isOnSettingsRoute = settingsItems.some((item) =>
    pathname.startsWith(item.matchPrefix),
  );
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const isSettingsOpen = manualOpen ?? isOnSettingsRoute;

  const isActive = (matchPrefix: string) => pathname.startsWith(matchPrefix);

  return (
    <div className="space-y-1 select-none">
      {/* Settings Collapsible Parent */}
      <div>
        <button
          type="button"
          onClick={() => setManualOpen(!isSettingsOpen)}
          className={`w-full flex items-center justify-between p-2 text-sm rounded-md transition cursor-pointer ${
            settingsItems.some((item) => isActive(item.matchPrefix))
              ? "text-headerColor font-medium"
              : "text-grayColor1 hover:text-headerColor hover:bg-gray-50"
          }`}
        >
          <div className="flex items-center gap-3">
            <SettingIcon className="w-4.5 h-4.5" />
            <span>Industry Settings</span>
          </div>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isSettingsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Settings Submenu Items */}
        {isSettingsOpen && (
          <div className="mt-1 space-y-1 pl-2">
            {settingsItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.matchPrefix);

              return (
                <Link
                  key={item.slug}
                  href={item.slug}
                  onClick={onItemClick}
                  className={`flex items-center gap-2.5 p-2 text-sm rounded-md transition ${
                    active
                      ? "bg-lightGreenColor text-headerColor font-medium"
                      : "text-grayColor1 hover:text-headerColor hover:bg-gray-50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs sm:text-sm">{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

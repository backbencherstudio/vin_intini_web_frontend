"use client";

import {
  myItemsMenuItems,
  networkMenuItems,
  settingsMenuItems,
  type MenuItem,
} from "@/components/reusable/Allmenus";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SubscriptionCard from "../../mu/(subscription)/_component/SubscriptionCard";

/**
 * Left column of the member area. Network pages show "Manage Network" and the
 * member's own items; settings pages show the settings menu instead. Account
 * links (settings, billing) also live in the avatar menu.
 */
function MainPageLeftSidebar({ onItemClick }: { onItemClick?: () => void }) {
  const pathname = usePathname();
  const isSettingsPage = settingsMenuItems.some((item) =>
    pathname.startsWith(item.slug),
  );

  const isActive = (href: string): boolean => {
    if (href === "/mu/my-network/my-connection") {
      return pathname === "/mu/my-network/my-connection";
    }
    return pathname.startsWith(href);
  };

  // Laptop screens (short viewports) get tighter spacing, so the whole
  // column, Subscription card included, fits without scrolling.
  const renderLinks = (items: MenuItem[]) => (
    <div className="space-y-1 [@media(max-height:820px)]:space-y-0.5">
      {items.map((item) => (
        <Link
          key={item.slug}
          href={item.slug}
          onClick={onItemClick}
          className={`flex items-center gap-3 p-2 [@media(max-height:820px)]:py-1.5 text-sm rounded-md transition ${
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
  );

  return (
    <div className="flex flex-col justify-between min-h-[calc(100vh-170px)] h-full">
      <div>
        <h3 className="text-lg border-b border-borderColor min-h-[66px] pb-3 flex items-center font-semibold text-headerColor">
          {isSettingsPage ? "Settings" : "Manage Network"}
        </h3>

        {isSettingsPage ? (
          <div className="mt-4">{renderLinks(settingsMenuItems)}</div>
        ) : (
          <>
            <div className="mt-4 [@media(max-height:820px)]:mt-3">
              {renderLinks(networkMenuItems)}
            </div>

            <h4 className="mt-6 mb-2 border-t border-borderColor pt-5 [@media(max-height:820px)]:mt-4 [@media(max-height:820px)]:pt-3 px-2 text-xs font-semibold uppercase tracking-wide text-grayColor1">
              My Items
            </h4>
            {renderLinks(myItemsMenuItems)}
          </>
        )}
      </div>

      <div className="pt-6 [@media(max-height:820px)]:pt-4">
        <SubscriptionCard />
      </div>
    </div>
  );
}

export default MainPageLeftSidebar;

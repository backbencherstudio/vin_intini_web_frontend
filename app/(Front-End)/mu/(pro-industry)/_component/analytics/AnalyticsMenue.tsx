"use client";

import { cn, scrollToTop } from "@/lib/utils";
import { keepScrollOnNextNavigation } from "@/components/reusable/ScrollToTopOnNavigate";
import Link from "next/link";
import { usePathname } from "next/navigation";

function AnalyticsMenue({
  menuData,
  initialPath,
  replace = false,
  variant = "pill",
}: {
  menuData: { id: number; title: string; href: string }[];
  initialPath?: string;
  /** Switch tabs without adding history, so Back leaves the page in one click. */
  replace?: boolean;
  /** "tab": flat tabs like the Activity tabs on a member profile. */
  variant?: "pill" | "tab";
}) {
  const pathName = usePathname();
  const isActive = (href: string): boolean => {
    if (href === initialPath) {
      return pathName === initialPath;
    }
    return pathName.startsWith(href);
  };
  if (variant === "tab") {
    return (
      <div className="w-full overflow-x-auto scrollbar-hide border-y flex border-borderColor">
        {menuData.map((menu) => (
          <Link
            key={menu.id}
            href={menu.href}
            replace={replace}
            // Tabs sit under the page header: switching one keeps the page where it
            // is, like the profile Activity tabs, instead of jumping to the top.
            scroll={false}
            onClick={(e) => {
              // Only for a real move to another tab in this window, so the flag
              // cannot linger and affect a later, unrelated navigation.
              if (
                menu.href !== pathName &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey
              ) {
                keepScrollOnNextNavigation();
              }
            }}
            className={cn(
              "flex items-center justify-center whitespace-nowrap px-5 py-2 text-sm font-medium transition-colors cursor-pointer",
              isActive(menu.href)
                ? "bg-bgLightColor border-t border-grayColor1 border-b text-headerColor"
                : "bg-white text-descriptionColor hover:bg-bgLightColor hover:text-headerColor",
            )}
          >
            {menu.title}
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto scrollbar-hide py-1">
      <div className="my-2 max-w-full md:max-w-auto w-full flex gap-2.5 items-center">
        {menuData.map((menu) => (
          <Link
            key={menu.id}
            href={menu.href}
            replace={replace}
            onClick={scrollToTop}
            className={cn(
              "text-sm border text-nowrap font-medium rounded-full py-2 px-4 transition-all duration-200 cursor-pointer select-none",
              isActive(menu.href)
                ? "text-white bg-primaryColor border-primaryColor shadow-xs font-semibold"
                : "border-borderColor text-grayColor1 bg-white hover:text-headerColor hover:bg-gray-50",
            )}
          >
            {menu.title}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default AnalyticsMenue;

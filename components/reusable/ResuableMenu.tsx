"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function ResuableMenu({
  menuData,
  initialPath,
}: {
  menuData: { id: number; title: string; href: string }[];
  initialPath?: string;
}) {
  const pathName = usePathname();
  const isActive = (href: string): boolean => {
    if (href === initialPath) {
      return pathName === initialPath;
    }
    return pathName.startsWith(href);
  };
  return (
    // Same look as the profile and company page tabs (AnalyticsMenue, variant "tab").
    <div className="w-full overflow-x-auto scrollbar-hide border-y border-borderColor bg-white">
      <div className="flex w-max min-w-full items-center">
        {menuData.map((menu) => (
          <Link
            key={menu.id}
            href={menu.href}
            className={`shrink-0 whitespace-nowrap px-5 py-2 text-sm font-medium transition ${
              isActive(menu.href)
                ? "bg-bgLightColor border-y border-grayColor1 text-headerColor"
                : "bg-white text-descriptionColor hover:bg-bgLightColor hover:text-headerColor"
            }`}
          >
            {menu.title}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default ResuableMenu;

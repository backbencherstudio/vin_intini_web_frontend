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
    // Selected tab uses the same light green as the selected item in the left sidebar.
    <div className="w-full overflow-x-auto scrollbar-hide border-y border-[#E0E0E1] bg-white">
      <div className="flex w-max min-w-full items-center">
        {menuData.map((menu) => (
          <Link
            key={menu.id}
            href={menu.href}
            className={`shrink-0 whitespace-nowrap px-5 py-2 text-sm font-medium transition ${
              isActive(menu.href)
                ? "bg-lightGreenColor text-headerColor"
                : "bg-white text-[#78797E] hover:bg-gray-50 hover:text-headerColor"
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

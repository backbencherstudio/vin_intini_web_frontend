"use client";

import {
  getProIndustryMenuItems,
  jobsMenuItems,
  mainMenuItems,
  MenueArrowDownIcon,
  myItemsMenuItems,
  networkMenuItems,
  sectionMenuIcons,
  settingsMenuItems,
  type MenuItem,
} from "@/components/reusable/Allmenus";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGetIndustryUnreadMessagesCountQuery } from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { cn, scrollToTop } from "@/lib/utils";
import mainLogo from "@/public/logo.png";
import { PencileIcon, PublicationsMenueIcon } from "@/public/svgIcons/Icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { HiOutlineMenu, HiX } from "react-icons/hi";
import SubscriptionCard from "../../mu/(subscription)/_component/SubscriptionCard";
import UserHeaderInfo from "./UserHeaderInfo";

export default function MainNavbar() {
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdownSlug, setOpenDropdownSlug] = useState<string | null>(null);
  const [openMobileDropdownSlug, setOpenMobileDropdownSlug] = useState<
    string | null
  >(null);

  const user = useGetUserProfileQuery("userProfile").data;
  const hasCompany = Boolean(
    user?.industry?.has_company || user?.industry?.company?.id,
  );
  const { data: industryOwnerUnreadData } =
    useGetIndustryUnreadMessagesCountQuery(
      { mode: "industry" },
      { skip: !hasCompany || !user?.user?.id },
    );
  const industryOwnerUnreadCount = Number(
    industryOwnerUnreadData?.data?.unread_conversation_count ?? 0,
  );
  const isIndustry =
    user?.subscription?.plan_type === "industry" || hasCompany;
  const isPremium =
    !isIndustry &&
    (user?.subscription?.plan_type === "premium" ||
      Boolean(user?.subscription?.is_subscribed));
  // After a Premium plan ends the member can still open their publications (to see or delete them).
  const showPublications =
    isPremium || (!isIndustry && Number(user?.my_publications_count ?? 0) > 0);

  const isActive = (href: string): boolean => {
    if (href === "/mu/home") {
      return pathname === "/mu/home";
    }
    return pathname.startsWith(href);
  };

  const companyId = user?.industry?.company?.id;
  const proIndustryMenuItems = getProIndustryMenuItems(companyId);
  // The drawer shows everything the desktop dashboard sidebar does, its "Industry Settings" too.
  const mobileProIndustryItems: MenuItem[] = companyId
    ? [
        ...proIndustryMenuItems,
        {
          label: "Edit Industry",
          slug: `/mu/create-company-page/${companyId}`,
          icon: PencileIcon,
        },
      ]
    : proIndustryMenuItems;

  /** A drawer link is current on its own page and the pages under it (a job, a product...). */
  const isLinkActive = (slug: string): boolean => {
    const path = slug.split("?")[0];
    if (path === "/mu/jobs" || path === "/mu/home") return pathname === path;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  useEffect(() => {
    if (!menuOpen) return;

    if (networkMenuItems.some((item) => pathname.startsWith(item.slug))) {
      setOpenMobileDropdownSlug("mobile-network");
      return;
    }
    if (jobsMenuItems.some((item) => pathname.startsWith(item.slug))) {
      setOpenMobileDropdownSlug("mobile-jobs");
      return;
    }
    if (mobileProIndustryItems.some((item) => isLinkActive(item.slug))) {
      setOpenMobileDropdownSlug("mobile-pro-industry");
      return;
    }
    if (myItemsMenuItems.some((item) => pathname.startsWith(item.slug))) {
      setOpenMobileDropdownSlug("mobile-my-items");
      return;
    }
    if (settingsMenuItems.some((item) => pathname.startsWith(item.slug))) {
      setOpenMobileDropdownSlug("mobile-settings");
      return;
    }
    const activeDropdown = mainMenuItems.find(
      (item) => item.isDropdown && pathname.startsWith(item.slug),
    );
    setOpenMobileDropdownSlug(activeDropdown ? activeDropdown.slug : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the menu lists follow companyId
  }, [menuOpen, pathname, companyId]);

  const renderMobileSection = (
    title: string,
    sectionSlug: string,
    sectionIcon: ComponentType<{ className?: string }>,
    items: MenuItem[],
  ) => {
    const isOpen = openMobileDropdownSlug === sectionSlug;
    const SectionIcon = sectionIcon;

    return (
      <div key={sectionSlug} className="py-1">
        <button
          type="button"
          onClick={() =>
            setOpenMobileDropdownSlug((previous) =>
              previous === sectionSlug ? null : sectionSlug,
            )
          }
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-sm p-2 text-base",
            items.some((item) => isLinkActive(item.slug))
              ? "bg-whiteColor text-primaryColor"
              : "text-white",
          )}
        >
          <span className="flex items-center gap-2">
            <SectionIcon className="h-4.5 w-4.5" />
            {title}
          </span>
          <MenueArrowDownIcon
            className={cn(
              "h-3 w-3 transition-transform duration-200",
              isOpen ? "rotate-180" : "",
            )}
          />
        </button>

        {isOpen && (
          <div className="ml-3 mt-1 space-y-0.5 border-l border-white/20 pl-3">
            {items.map((item) => (
              <Link
                key={item.slug}
                href={item.slug}
                className={cn(
                  "flex items-center gap-2 rounded-sm p-1.5 text-sm transition hover:bg-white hover:text-primaryColor",
                  isLinkActive(item.slug)
                    ? "bg-whiteColor text-primaryColor"
                    : "text-white/90",
                )}
                onClick={() => {
                  setMenuOpen(false);
                }}
              >
                <item.icon className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {item.slug === "/mu/industry-message" &&
                  industryOwnerUnreadCount > 0 && (
                    <span className="ml-auto inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-redColor px-1 text-[10px] font-semibold text-whiteColor">
                      {industryOwnerUnreadCount > 99
                        ? "99+"
                        : industryOwnerUnreadCount}
                    </span>
                  )}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 left-0 w-full bg-whiteColor shadow-[0_2px_4px_0_rgba(0,0,0,0.03),0_16px_24px_0_rgba(0,0,0,0.01)] z-99 transition-all">
      <div className="container mx-auto flex items-center justify-between py-2 sm:py-2.5 md:py-3 min-h-[64px] md:min-h-[70px]">
        <Link href="/mu/home" prefetch={false} onClick={scrollToTop} className="flex items-center shrink-0">
          <Image
            src={mainLogo}
            alt="Logo"
            width={240}
            height={38}
            className="w-[165px] sm:w-[190px] min-[1132px]:w-[205px] xl:w-[240px] h-auto block"
            priority
          />
        </Link>

        <nav className="hidden space-x-4 xl:space-x-6 text-base min-[1132px]:flex items-center">
          {mainMenuItems.map((item) => {
            if (item.isDropdown) {
              const isDropdownOpen = openDropdownSlug === item.slug;

              return (
                <DropdownMenu
                  key={item.slug}
                  modal={false}
                  open={isDropdownOpen}
                  onOpenChange={(open) =>
                    setOpenDropdownSlug(open ? item.slug : null)
                  }
                >
                  <DropdownMenuTrigger asChild className="focus:outline-0">
                    <button
                      type="button"
                      className={cn(
                        "group flex w-fit flex-col items-center gap-1 whitespace-nowrap text-sm transition cursor-pointer hover:text-headerColor",
                        isActive(item.slug) || isDropdownOpen
                          ? "text-headerColor"
                          : "text-grayColor1",
                      )}
                    >
                      <item.icon className="h-4.5 w-4.5" />
                      <span className="flex items-center gap-1">
                        {item.label}
                        <MenueArrowDownIcon
                          className={cn(
                            "inline-block h-3 w-3 transition-transform duration-200",
                            isDropdownOpen
                              ? "rotate-180 text-headerColor"
                              : "text-grayColor1",
                          )}
                        />
                      </span>
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="center"
                    className="mt-3 w-51.25  rounded-xl bg-whiteColor p-2 shadow-[0_10px_25px_rgba(0,0,0,0.08)]"
                  >
                    {item.dropdownItems?.map((dropdownItem, index) => (
                      <DropdownMenuItem
                        key={dropdownItem.slug}
                        asChild
                        className={cn(
                          "cursor-pointer hover:bg-bgLightColor rounded-none px-3 py-2! text-base font-medium text-headerColor focus:bg-transparent",
                          index !== item.dropdownItems!.length - 1
                            ? "border-b border-borderColor"
                            : "",
                        )}
                      >
                        <Link href={dropdownItem.slug}>
                          {dropdownItem.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }

            return (
              <Link
                key={item.slug}
                href={item.slug}
                prefetch={false}
                onClick={item.slug === "/mu/home" ? scrollToTop : undefined}
                className={cn(
                  "flex w-fit flex-col items-center gap-1 whitespace-nowrap text-sm transition hover:text-headerColor",
                  isActive(item.slug) ? "text-headerColor" : "text-grayColor1",
                )}
              >
                <item.icon className="h-4.5 w-4.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 min-[1132px]:gap-3.5">
          <UserHeaderInfo />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="text-2xl border p-0.5 rounded text-headerColor focus:outline-none min-[1132px]:hidden"
          >
            {menuOpen ? <HiX /> : <HiOutlineMenu />}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "fixed top-0 right-0 z-50 h-screen w-full space-y-3 bg-blackColor/20 backdrop-blur-xs transform transition-transform duration-300 ease-in-out min-[1132px]:hidden",
          menuOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="absolute top-0 right-0 flex flex-col h-dvh max-h-dvh max-w-[320px] w-[80%] bg-primaryColor shadow-2xl">
          <div className="flex w-full items-center justify-between bg-white px-4 py-3.5 border-b border-borderColor shrink-0">
            <Image
              src={mainLogo}
              alt="Logo"
              width={1801}
              height={606}
              className="h-auto w-[150px]"
            />
            <button
              aria-label="close-menu"
              className="text-headerColor hover:opacity-75 transition cursor-pointer"
              onClick={() => setMenuOpen(false)}
            >
              <HiX className="text-2xl" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain scrollbar-hide p-4 pb-8">
          {mainMenuItems.map((item) => {
            if (item.slug === "/mu/my-network/my-connection") {
              return renderMobileSection(
                "Network",
                "mobile-network",
                sectionMenuIcons.network,
                networkMenuItems,
              );
            }

            if (item.slug === "/mu/jobs") {
              return renderMobileSection(
                "Jobs",
                "mobile-jobs",
                sectionMenuIcons.jobs,
                jobsMenuItems,
              );
            }

            const isMobileDropdownOpen = openMobileDropdownSlug === item.slug;

            if (item.isDropdown) {
              return (
                <div key={item.slug} className="py-1">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMobileDropdownSlug((previous) =>
                        previous === item.slug ? null : item.slug,
                      )
                    }
                    className={cn(
                      "flex w-full items-center rounded-sm justify-between gap-2 p-2 text-base",
                      isActive(item.slug)
                        ? "text-primaryColor bg-whiteColor"
                        : "text-white",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <item.icon className="h-4.5 w-4.5" />
                      {item.label}
                    </span>
                    <MenueArrowDownIcon
                      className={cn(
                        "h-3 w-3 transition-transform duration-200",
                        isMobileDropdownOpen ? "rotate-180" : "",
                        isActive(item.slug)
                          ? "text-primaryColor"
                          : "text-white",
                      )}
                    />
                  </button>

                  {isMobileDropdownOpen && (
                    <div className="ml-6 mt-1 space-y-0.5  border-l border-white/20 pl-3">
                      {item.dropdownItems?.map((dropdownItem) => (
                        <Link
                          key={dropdownItem.slug}
                          href={dropdownItem.slug}
                          className={cn(
                            "block p-1.5 rounded-sm text-sm text-white/90 transition hover:text-primaryColor hover:bg-white",
                            pathname === dropdownItem.slug
                              ? "text-primaryColor bg-whiteColor"
                              : "text-white/90",
                          )}
                          onClick={() => {
                            setMenuOpen(false);
                          }}
                        >
                          {dropdownItem.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.slug}
                href={item.slug}
                prefetch={false}
                className={cn(
                  "flex items-center gap-2 p-2 rounded-sm text-base",
                  isLinkActive(item.slug)
                    ? "text-primaryColor bg-whiteColor"
                    : "text-white",
                )}
                onClick={() => {
                  setMenuOpen(false);
                  if (item.slug === "/mu/home") scrollToTop();
                }}
              >
                <item.icon className="h-4.5 w-4.5" />
                {item.label}
              </Link>
            );
          })}
          {showPublications && (
            <Link
              href="/mu/premium/publications"
              className={cn(
                "flex items-center gap-2 p-2 rounded-sm text-base",
                pathname.startsWith("/mu/premium/publications")
                  ? "text-primaryColor bg-whiteColor"
                  : "text-white",
              )}
              onClick={() => {
                setMenuOpen(false);
              }}
            >
              <PublicationsMenueIcon className="h-4.5 w-4.5" />
              Publications
            </Link>
          )}
          {isIndustry &&
            renderMobileSection(
              "Industry Pro Dashboard",
              "mobile-pro-industry",
              sectionMenuIcons.proIndustry,
              mobileProIndustryItems,
            )}
          {renderMobileSection(
            "My Items",
            "mobile-my-items",
            sectionMenuIcons.myItems,
            myItemsMenuItems,
          )}
          {renderMobileSection(
            "Settings",
            "mobile-settings",
            sectionMenuIcons.settings,
            settingsMenuItems,
          )}
          </div>
          {/* The plan card from the desktop sidebar: company, premium or upgrade. */}
          <div
            className="shrink-0 border-t border-white/15 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClickCapture={(event) => {
              if ((event.target as Element).closest("a")) setMenuOpen(false);
            }}
          >
            <div className="overflow-hidden rounded-xl bg-white">
              <SubscriptionCard />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

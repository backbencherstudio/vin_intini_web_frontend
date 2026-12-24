"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Cookies from "js-cookie";
import { useLogoutMutation } from "@/feature/slice/auth/authSlice";
import { useGetAdminAppealsQuery, useGetAdminUserReportsQuery } from "@/feature/slice/admin/reports/adminReportApi";
import { clearToken } from "@/lib/token";
import {
  ChevronDown,
  LogOut,
  Settings,
  BarChart3,
  X,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import logo from "@/public/logo.png";

import { SidebarData } from "./Dashboard-sidebar";
import { useSidebarHighlight } from "./sidebarHighlight";

const matchesRoute = (pathname: string, href?: string) =>
  Boolean(href && (pathname === href || pathname.startsWith(`${href}/`)));

const MODERATION_QUEUE_HREF = "/dashboard/safety-reports";

/** Reports + appeals waiting for a moderator; refreshed every minute. */
function useModerationQueueCount(): number {
  const { data: reports } = useGetAdminUserReportsQuery({ status: "open", per_page: 1 }, { pollingInterval: 60_000 });
  const { data: appeals } = useGetAdminAppealsQuery({ status: "pending", per_page: 1 }, { pollingInterval: 60_000 });
  return (reports?.summary?.open_reports ?? 0) + (appeals?.summary.pending ?? 0);
}

const groupContains = (pathname: string, item: (typeof SidebarData)[number]) =>
  Boolean(
    item.children?.some((child) => matchesRoute(pathname, child.href)) ||
      item.matchPaths?.some((path) => matchesRoute(pathname, path))
  );

export default function DashboardSidebar() {
  const pathname = usePathname();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const highlightedHref = useSidebarHighlight(pathname);
  const moderationCount = useModerationQueueCount();

  const [openMenus, setOpenMenus] = useState<string[]>([]);

  // Keep only the submenu containing the current route open.
  useEffect(() => {
    const activeGroup = SidebarData.find((item) => groupContains(pathname, item));

    setOpenMenus(activeGroup ? [activeGroup.id] : []);
  }, [pathname]);

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => (prev.includes(id) ? [] : [id]));
  };

  const [logoutApi] = useLogoutMutation();

  const logout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // fallback
    } finally {
      await clearToken();
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");
      Cookies.remove("token");
      window.location.href = "/admin/login";
    }
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-[#E5E7EB]">

      {/* ================= HEADER (FIXED LOGO) ================= */}
      <SidebarHeader className="h-16 shrink-0 border-b border-[#E5E7EB] bg-white px-4 flex flex-row items-center justify-between md:justify-center">
        <Link href="/dashboard" className="flex items-center justify-center">
          <Image
            src={logo}
            alt="Mind Unite Logo"
            width={200}
            height={30}
            className="h-8 max-w-[190px] w-auto object-contain transition-all"
            priority
          />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setOpenMobile(false)}
            className="inline-flex items-center justify-center rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 md:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </SidebarHeader>

      {/* ================= CONTENT ================= */}
      <SidebarContent className="bg-white">
        <SidebarGroup className="px-3 py-3">

          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">

              {SidebarData.map((item) => {
                const Icon = item.icon;
                const hasChildren = !!item.children?.length;
                const isOpen = openMenus.includes(item.id);

                const active =
                  (item.id === "dashboard"
                    ? pathname === item.href
                    : matchesRoute(pathname, item.href)) ||
                  groupContains(pathname, item);

                return (
                  <React.Fragment key={item.id}>

                    {/* Parent */}
                    <SidebarMenuItem>
                      {hasChildren ? (
                        <SidebarMenuButton
                          onClick={() => toggleMenu(item.id)}
                          aria-expanded={isOpen}
                          className={`h-11 rounded-lg transition-colors duration-200 ${active
                            ? "text-[#111827]"
                            : "text-[#374151] hover:bg-gray-50"
                            } ${isOpen ? "focus-visible:ring-0" : ""}`}
                        >
                          <Icon className="h-4 w-4" />

                          <span className="text-headerColor text-[17px] font-normal leading-[24px] tracking-[0.08px]">{item.name}</span>

                          <ChevronDown
                            className={`ml-auto h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                              }`}
                          />
                        </SidebarMenuButton>
                      ) : (
                        <SidebarMenuButton
                          asChild
                          className={`h-11 rounded-lg transition-colors duration-200 ${active
                            ? "bg-[#D3F4EF] text-[#111827]"
                            : "text-[#374151] hover:bg-gray-50"
                            }`}
                        >
                          <Link href={item.href!} onClick={() => { if (isMobile) setOpenMobile(false); }} className="relative">
                            <Icon className="h-4 w-4" />
                            <span className="text-headerColor text-[17px] font-normal leading-[24px] tracking-[0.08px]">{item.name}</span>
                            {item.href === MODERATION_QUEUE_HREF && moderationCount > 0 && (
                              state === "collapsed" && !isMobile ? (
                                <span
                                  className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500"
                                  aria-label={`${moderationCount} reports and appeals need a decision`}
                                />
                              ) : (
                                <span
                                  className="ml-auto rounded-full bg-amber-500 px-1.5 text-[11px] font-bold leading-5 text-white"
                                  title={`${moderationCount} reports and appeals need a decision`}
                                >
                                  {moderationCount > 99 ? "99+" : moderationCount}
                                </span>
                              )
                            )}
                          </Link>
                        </SidebarMenuButton>
                      )}
                    </SidebarMenuItem>

                    {/* Submenu */}
                    {hasChildren && state === "expanded" && (
                      <div
                        aria-hidden={!isOpen}
                        inert={!isOpen}
                        className={`ml-5 grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
                      >
                        <div className="relative min-h-0 space-y-1 overflow-hidden pl-4 before:absolute before:bottom-5 before:left-1 before:top-0 before:w-px before:bg-gray-200 before:content-['']">
                          {item.children?.map((child) => {
                            const ChildIcon = child.icon;
                            const active = matchesRoute(pathname, child.href) || child.href === highlightedHref;

                            return (
                              <SidebarMenuItem
                                key={child.id}
                                className={`before:absolute before:-left-3 before:top-1/2 before:w-3 before:border-t before:content-[''] ${active ? "before:border-primaryColor" : "before:border-gray-300"}`}
                              >
                                <SidebarMenuButton
                                  asChild
                                  className={`h-10 rounded-md transition-colors duration-200 ${active
                                    ? "bg-[#D3F4EF] text-headerColor text-base font-semibold leading-6 tracking-[0.08px]"
                                    : "text-[#6B7280] hover:bg-gray-50"
                                    }`}
                                >
                                  <Link
                                    href={child.href}
                                    onClick={() => {
                                      if (isMobile) {
                                        setOpenMobile(false);
                                      }
                                    }}
                                  >
                                    <ChildIcon className="h-3.5 w-3.5" />
                                    <span className="text-headerColor text-[17px] font-normal leading-[24px] tracking-[0.08px]">{child.name}</span>
                                  </Link>
                                </SidebarMenuButton>
                              </SidebarMenuItem>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  </React.Fragment>
                );
              })}

            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ================= FOOTER ================= */}
      <SidebarFooter className="bg-white px-3 pb-4 border-t border-[#F3F4F6]">
        <SidebarMenu className="space-y-1">
          {/* Logout */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              className="h-11 rounded-lg text-red-500 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-[17px] leading-[24px] tracking-[0.08px]">Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

    </Sidebar>
  );
}

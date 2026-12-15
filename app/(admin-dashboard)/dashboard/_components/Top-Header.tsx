"use client";

import Breadcrumb from "@/components/reusable/dashboard/BreadCumb";
import Image from "next/image";
import AdminNotificationBell from "./AdminNotificationBell";
import { Menu, X } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { useLogoutMutation } from "@/feature/slice/auth/authSlice";
import { clearToken } from "@/lib/token";
import adminProfile from "@/public/images/admin/profile.png";
import Cookies from "js-cookie";
import Link from "next/link";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// General and Notification Settings are hidden until those admin pages save
// for real. Set to true to show them again.
const SHOW_UNFINISHED_SETTINGS = false;

export default function TopHeader() {
  const { openMobile, setOpenMobile } = useSidebar();

  // /me works for every role; /profile is for members only and answers 403 to an admin.
  const { data } = useGetUserProfileQuery("user");
  const profile = data?.user;
  const profileName =
    profile?.full_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    "Administrator";

  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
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
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-[#E5E7EB] bg-white px-4 md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOpenMobile(!openMobile)}
          className="inline-flex items-center justify-center rounded-md p-1.5 text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none md:hidden"
          aria-label="Toggle navigation menu"
        >
          {openMobile ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>

        <Breadcrumb />
      </div>

      <div className="flex items-center justify-center gap-5">
        <AdminNotificationBell />

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open admin account menu"
              className="rounded-full outline-none ring-offset-2 transition hover:ring-2 hover:ring-primaryColor focus-visible:ring-2 focus-visible:ring-primaryColor"
            >
              <Image
                src={profile?.profile_image_url || adminProfile}
                alt={`${profileName} profile`}
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover"
                priority
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="bottom"
            sideOffset={8}
            collisionPadding={8}
            className="w-64 max-sm:w-48"
          >
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm font-medium text-headerColor">
                {profileName}
              </p>
              {profile?.email && (
                <p className="truncate text-xs text-grayColor1">
                  {profile.email}
                </p>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <LayoutDashboard />
                Dashboard
              </Link>
            </DropdownMenuItem>
            {SHOW_UNFINISHED_SETTINGS && (
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings/general-settings">
                  <Settings />
                  General Settings
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings/security">
                <ShieldCheck />
                Security Settings
              </Link>
            </DropdownMenuItem>
            {SHOW_UNFINISHED_SETTINGS && (
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings/notification-settings">
                  <Bell />
                  Notification Settings
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={handleLogout}
              className="text-red-600 focus:text-red-600"
            >
              <LogOut className="text-red-600 opacity-100" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";


import DashboardSidebar from "./dashboard/_components/sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import TopHeader from "./dashboard/_components/Top-Header";
import AdminInspectorProvider from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const [checked, setChecked] = useState(false);
  useEffect(() => {
    const token = Cookies.get("accessToken") || Cookies.get("token");
    if (!token) {
      router.push("/admin/login");
      return;
    }

    try {
      const parts = token.split(".");
      if (parts.length !== 3) {
        router.replace("/admin/login");
        return;
      }

      const payload = JSON.parse(
        atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
      );
      if (payload?.exp && payload.exp * 1000 <= Date.now()) {
        Cookies.remove("accessToken");
        router.replace("/admin/login?expired=1");
        return;
      }
      if (payload?.role !== "admin" && payload?.role !== "super-admin") {
        router.replace("/mu/home");
        return;
      }
    } catch {
      Cookies.remove("accessToken");
      router.replace("/admin/login");
      return;
    }

    setChecked(true);
  }, [router]);

  if (!checked) return null;

  return (
    <SidebarProvider>
      {/* Sidebar with fixed SidebarHeader containing MindUnite Logo at top: 0 */}
      <DashboardSidebar />

      {/* Main Content Area beside Sidebar */}
      <div className="flex flex-1 flex-col min-w-0 min-h-screen">
        {/* Top Header pinned at top of content area */}
        <TopHeader />

        {/* Page Content */}
        <main className="flex-1 w-full overflow-auto px-4 py-6 md:px-6 md:py-8">
          <div className="admin-dashboard-content w-full">
            <AdminInspectorProvider>{children}</AdminInspectorProvider>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}

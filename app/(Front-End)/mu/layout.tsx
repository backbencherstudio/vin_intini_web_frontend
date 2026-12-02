import { headers } from "next/headers";
import React from "react";
import RootProtectedLayout from "../_components/RootProtectedLayout";

async function Layout({ children }: { children: React.ReactNode }) {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";

  return (
    <div
      className={`${pathname.includes("/mu/settings") || pathname.includes("/mu/message") || pathname.includes("/mu/industry-message") ? "bg-bgLightColor" : "bg-white"}`}
    >
      <RootProtectedLayout>{children}</RootProtectedLayout>
    </div>
  );
}

export default Layout;

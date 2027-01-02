import React from "react";
import ProfileBackBar from "../../../_components/ProfileBackBar";

async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div>
      {/* The profile layout above already pads the top, so the bar adds no top margin. */}
      <ProfileBackBar kind="member" id={id} className="mt-0 md:mt-0" />
      {children}
    </div>
  );
}

export default Layout;

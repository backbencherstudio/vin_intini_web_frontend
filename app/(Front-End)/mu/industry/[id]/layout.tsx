import React from "react";
import AnalyticsMenue from "../../(pro-industry)/_component/analytics/AnalyticsMenue";
import RelatedIndustry from "../../(pro-industry)/_component/RelatedIndustry";
import IndustryHeroSection from "../../(pro-industry)/industry-profile/_component/IndustryHeroSection";
import ProfileBackBar from "../../../_components/ProfileBackBar";

async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const menuData = [
    {
      id: 1,
      title: "Posts",
      href: `/mu/industry/${id}`,
    },
    {
      id: 2,
      title: "Jobs",
      href: `/mu/industry/${id}/job-post`,
    },
    {
      id: 3,
      title: "Products",
      href: `/mu/industry/${id}/products-advertisement`,
    },
    {
      id: 4,
      title: "Publications",
      href: `/mu/industry/${id}/publications`,
    },
  ];
  return (
    // Two columns like a member profile: the company on the left, related companies on the right.
    <div className="lg:grid lg:grid-cols-9 xl:grid-cols-11 gap-6 pb-10 md:pb-14 xl:pb-20">
      <div className="xl:col-span-8 lg:col-span-6 min-w-0">
        <ProfileBackBar kind="company" id={id} />
        <IndustryHeroSection userId={id} />
        <div className="mt-6">
          <AnalyticsMenue
            menuData={menuData}
            initialPath={`/mu/industry/${id}`}
            replace
            variant="tab"
          />
        </div>
        {children}
      </div>
      <aside className="hidden lg:block col-span-3 lg:sticky lg:top-19 lg:h-[calc(100vh-5rem)] lg:overflow-y-auto scrollbar-hide self-start border-l border-borderColor pl-6 pt-4 md:pt-6">
        <RelatedIndustry industryId={id} />
      </aside>
    </div>
  );
}

export default Layout;

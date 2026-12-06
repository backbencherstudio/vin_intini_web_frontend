// app/(Frond-End)/mu/[id]/(muGroup)/psychology-network/industry/layout.tsx

import { IndustrySidebar } from "./_components/IndustrySidebar";
import PsychologyPartnersSlider from "./_components/PsychologyPartnersSlider";

export default function IndustryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Mobile Layout - Keep as is */}
      <div className="flex w-full flex-col gap-4 pt-4 pb-8 mb-4 md:gap-6 md:pt-6 md:pb-10 lg:hidden">
        <IndustrySidebar />
        <div className="w-full min-w-0">
          <PsychologyPartnersSlider />
          {children}
        </div>
      </div>

      {/* Desktop Layout - Matches Home page spacing & left sidebar width */}
      <div className="hidden w-full gap-6 lg:py-10 mb-10 lg:grid lg:grid-cols-8 xl:grid-cols-10">
        {/* Left Sidebar - Sticky with bounded height above footer */}
        <div className="col-span-2 shrink-0 lg:sticky lg:top-25 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto self-start">
          <IndustrySidebar />
        </div>

        {/* Main Content - Scrollable */}
        <div className="lg:col-span-6 xl:col-span-8 min-w-0 lg:border-l lg:pl-6 border-borderColor">
          <PsychologyPartnersSlider />
          {children}
        </div>

        {/* Right Sidebar - Sticky with proper offset */}
        {/* <div className="sticky top-24 h-fit col-span-1 shrink-0">
          <PartnersSidebar />
        </div> */}
      </div>
    </>
  );
}

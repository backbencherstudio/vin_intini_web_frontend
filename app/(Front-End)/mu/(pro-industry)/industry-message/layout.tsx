"use client";

import { useParams } from "next/navigation";
import IndustryMessageUserSection from "./_component/IndustryMessageUserSection";

function Layout({ children }: { children: React.ReactNode }) {
  const params = useParams();

  return (
    <div className="pt-3 pb-3 md:pt-4 md:pb-6">
      <div className="h-full w-full max-w-full bg-white rounded-xl md:rounded-2xl border border-gray-200/85 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col md:flex-row">
        {/* Conversations Sidebar */}
        <div
          className={`w-full max-w-full min-w-0 md:w-[330px] md:min-w-[330px] lg:w-[360px] lg:min-w-[360px] xl:w-[380px] xl:min-w-[380px] shrink-0 md:border-r border-gray-200/80 bg-white ${
            params?.id ? "hidden" : "block"
          } md:flex flex-col`}
        >
          <IndustryMessageUserSection />
        </div>

        {/* Conversation Root Pane */}
        <div className={`w-full max-w-full ${params?.id ? "block" : "hidden"} md:block flex-1 min-w-0 bg-white`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;


"use client";
import { useParams } from "next/navigation";
import Breadcrumb from "../../_components/Breadcrumb";
import MessageUserSection from "./_component/MessageUserSection";

function Layout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  return (
    <div className="pt-3 pb-3 md:pt-0 md:pb-6">
      <div className="hidden md:block">
        <Breadcrumb className="my-2! md:my-2.5!" />
      </div>
      <div className="h-full w-full max-w-full rounded-xl md:rounded-2xl border border-gray-200/85 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col md:flex-row">
        {/* Sidebar */}
        <div
          className={`w-full max-w-full min-w-0 md:w-[330px] md:min-w-[330px] lg:w-[360px] lg:min-w-[360px] xl:w-[380px] xl:min-w-[380px] shrink-0 md:border-r border-gray-200/80 bg-white ${params?.id ? "hidden" : "block"} md:flex flex-col`}
        >
          <MessageUserSection />
        </div>
        <div className={`w-full max-w-full flex-1 min-w-0 bg-white ${params?.id ? "block" : "hidden"} md:block`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;

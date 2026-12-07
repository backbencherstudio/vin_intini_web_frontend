"use client";

import {
  useGetBiotechnologyQuery,
  useGetProductFeedQuery,
} from "@/feature/slice/biotechnologySlice";
import { LayoutGrid, Menu } from "lucide-react";
import React from "react";
import {
  IndustryFeedTabItem,
  IndustryFeedTabs,
  IndustryHeader,
} from "../../_components";

function NeurosciencePsycopharmaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: pharmaData } = useGetBiotechnologyQuery({
    network_type: "neuroscience",
    industry_type: "psychotropics",
    view: "overview",
  });

  const { data: feedData } = useGetProductFeedQuery({
    network_type: "neuroscience",
    industry_type: "psychotropics",
    view: "all",
    per_page: 12,
  });

  const raw = pharmaData?.data;
  const sectionsCount = raw?.length || raw?.sections?.length || 0;

  const productsCount =
    feedData?.pagination?.total ||
    feedData?.total_products ||
    feedData?.total ||
    0;

  const tabs: IndustryFeedTabItem[] = [
    {
      id: "sections",
      label: "Categories View",
      href: "/mu/neuroscience-network/industry/psychopharmacology",
      icon: <Menu className="w-4 h-4" />,
      count: sectionsCount,
    },
    {
      id: "all-products",
      label: "All Products View",
      href: "/mu/neuroscience-network/industry/psychopharmacology/all-products",
      icon: <LayoutGrid className="w-4 h-4" />,
      count: productsCount,
    },
  ];

  return (
    <div className="w-full flex flex-col">
      {/* Desktop Header - Hidden on mobile */}
      <div className="hidden md:block">
        <IndustryHeader
          title="Psychotropics"
          description="Explore the latest psychopharmacology and psychotropic releases advancing brain health research and treatment."
        />
      </div>

      {/* Common Tabs Navigation and Search */}
      <IndustryFeedTabs
        initialPath="/mu/neuroscience-network/industry/psychopharmacology"
        tabs={tabs}
      />

      <div className="min-h-[640px] w-full min-w-0">{children}</div>
    </div>
  );
}

export default NeurosciencePsycopharmaLayout;

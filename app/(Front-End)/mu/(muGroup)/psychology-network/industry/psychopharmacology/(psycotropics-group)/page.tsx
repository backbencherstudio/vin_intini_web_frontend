"use client";

import { IndustryCategoriesView } from "../../_components";

export default function PsychopharmacologyPage() {
  return (
    <IndustryCategoriesView
      networkType="psychology"
      industryType="psychotropics"
      basePath="/mu/psychology-network/industry/psychopharmacology"
    />
  );
}

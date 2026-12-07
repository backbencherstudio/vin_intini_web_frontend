"use client";

import { IndustryAllProductsView } from "../../../_components";

export default function PsychopharmacologyAllProductsPage() {
  return (
    <IndustryAllProductsView
      networkType="psychology"
      industryType="psychotropics"
      loadingMoreLabel="Loading more medications..."
    />
  );
}

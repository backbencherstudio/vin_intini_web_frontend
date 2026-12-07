"use client";

import { IndustryAllProductsView } from "../../../_components";

export default function NeurosciencePsychopharmacologyAllProductsPage() {
  return (
    <IndustryAllProductsView
      networkType="neuroscience"
      industryType="psychotropics"
      loadingMoreLabel="Loading more medications..."
    />
  );
}

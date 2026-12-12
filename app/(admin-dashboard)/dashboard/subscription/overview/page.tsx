"use client";

import OverViewStatusCard from "@/app/(Front-End)/_components/adminDashboard/subscription/OverViewStatus";
import OverViewTable from "@/app/(Front-End)/_components/adminDashboard/subscription/OverViewTable";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function SubscriptionOverview({ initialStatus, initialSearch }: { initialStatus: string; initialSearch: string }) {
  // Shared so a summary card can filter the table, and the table's filter highlights its card.
  const [statusFilter, setStatusFilter] = useState(initialStatus);

  return (
    <div>
      <div>
        <OverViewStatusCard
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />
      </div>
      <div className="mt-8">
        <OverViewTable
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}

// A notification link can open the page filtered: ?status=past_due&search=member@email
function SubscriptionOverviewFromUrl() {
  const searchParams = useSearchParams();

  return (
    // Remount when a notification links here with a different filter.
    <SubscriptionOverview
      key={searchParams.toString()}
      initialStatus={searchParams.get("status") ?? ""}
      initialSearch={searchParams.get("search") ?? ""}
    />
  );
}

export default function Page() {
  return (
    <Suspense>
      <SubscriptionOverviewFromUrl />
    </Suspense>
  );
}

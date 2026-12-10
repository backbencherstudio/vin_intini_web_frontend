import { Suspense } from "react";
import UserReportsManagement from "@/app/(Front-End)/_components/adminDashboard/usermanagement/UserReports/UserReportsManagement";

export default function Page() {
  // The queue reads ?report= and ?tab= deep links, which needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <UserReportsManagement />
    </Suspense>
  );
}

import UsersDirectory from "@/app/(Front-End)/_components/adminDashboard/usermanagement/UsersDirectory";
import { Suspense } from "react";

export default function Page() {
  // Filters are read from the URL, which needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <UsersDirectory />
    </Suspense>
  );
}

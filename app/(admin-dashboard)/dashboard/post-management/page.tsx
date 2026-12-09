import PostManagement from "@/app/(Front-End)/_components/adminDashboard/postManagement/PostManagement";
import { Suspense } from "react";

export default function Page() {
  // PostManagement reads ?group_id= from the URL.
  return (
    <Suspense>
      <PostManagement />
    </Suspense>
  );
}

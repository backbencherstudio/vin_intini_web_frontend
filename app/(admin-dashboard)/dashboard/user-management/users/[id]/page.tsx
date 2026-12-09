import AdminUserProfilePage from "@/app/(Front-End)/_components/adminDashboard/usermanagement/AdminUserProfilePage";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    notFound();
  }

  return (
    <Suspense>
      <AdminUserProfilePage userId={id} />
    </Suspense>
  );
}

import { redirect } from "next/navigation";

/** Legacy URL — user records now live at /dashboard/user-management/users/{id}. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/dashboard/user-management/users/${encodeURIComponent(id)}`);
}

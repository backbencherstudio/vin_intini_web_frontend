import PublicProfileView from "@/app/(Front-End)/_components/mainPage/profile/PublicProfileView";

async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  return <PublicProfileView userId={id} />;
}
export default Page;

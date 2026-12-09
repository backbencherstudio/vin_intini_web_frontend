import ModeratedPostsView from "./_components/ModeratedPostsView";

export default async function ModeratedPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ post?: string }>;
}) {
  const { post } = await searchParams;
  const focusPostId = post && /^\d+$/.test(post) ? Number(post) : null;

  return <ModeratedPostsView focusPostId={focusPostId} />;
}

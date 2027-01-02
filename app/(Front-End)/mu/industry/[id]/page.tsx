export const dynamic = "force-dynamic";

import PostList from "@/app/(Front-End)/_components/mainPage/post/PostList";

async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="">
      {/* Related companies now sit in the layout's right column, on every tab. */}
      <div className="mt-4">
        <PostList url={`/industry/post/view/${id}?page=1&per_page=10`} />
      </div>
    </div>
  );
}

export default Page;

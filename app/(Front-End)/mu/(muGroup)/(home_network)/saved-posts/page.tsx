export const dynamic = "force-dynamic";
import GroupSidbarWrapper from "@/app/(Front-End)/_components/mainPage/GroupSidbarWrapper";
import PostList from "@/app/(Front-End)/_components/mainPage/post/PostList";

function Page() {
  return (
    <div className="md:grid grid-cols-12 gap-6">
      <div className="md:col-span-8 col-span-12 space-y-4">
        <div className="border-b border-borderColor pb-4">
          <h1 className="text-xl font-semibold text-headerColor">Saved Posts</h1>
          <p className="mt-1 text-sm text-descriptionColor">
            Posts you saved from members, groups and industries. Only you can
            see this list.
          </p>
        </div>
        <PostList
          url="/saved-posts?per_page=10"
          removeOnUnsave
          emptyMessage="You haven't saved any posts yet. Use the menu on a post to save it."
        />
      </div>
      <div className="col-span-4 hidden md:block border-l border-borderColor pl-4 md:pl-6">
        <div className="md:sticky md:top-25 md:max-h-[calc(100vh-7rem)] md:overflow-y-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <GroupSidbarWrapper />
        </div>
      </div>
    </div>
  );
}

export default Page;

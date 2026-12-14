export const dynamic = "force-dynamic";
import GroupSidbarWrapper from "@/app/(Front-End)/_components/mainPage/GroupSidbarWrapper";
import CreatePostSection from "@/app/(Front-End)/_components/mainPage/post/CreatePostSection";
import PostList from "@/app/(Front-End)/_components/mainPage/post/PostList";

function Page() {
  return (
    <div className="md:grid grid-cols-12 gap-6">
      <div className="md:col-span-8 col-span-12 space-y-6">
        <CreatePostSection />
        <div>
          <PostList url="/newsfeed?page=1&per_page=10" />
        </div>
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

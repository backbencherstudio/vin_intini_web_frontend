export const dynamic = "force-dynamic";
import GroupSidbarWrapper from "@/app/(Front-End)/_components/mainPage/GroupSidbarWrapper";
import CreatePostSection from "@/app/(Front-End)/_components/mainPage/post/CreatePostSection";
import PostList from "@/app/(Front-End)/_components/mainPage/post/PostList";
import HomeProfileSetupCard from "@/app/(Front-End)/_components/mainPage/profile/HomeProfileSetupCard";

function Page() {
  return (
    <div className="md:grid grid-cols-12 gap-6">
      <div className="md:col-span-8 col-span-12 space-y-6">
        <HomeProfileSetupCard />
        <CreatePostSection />
        <div>
          <PostList url="/newsfeed?page=1&per_page=10" />
        </div>
      </div>
      <div className="col-span-4 hidden md:block border-l border-[#D2D2D5] pl-4 md:pl-6 h-full md:sticky md:top-25 md:h-[calc(100vh-5rem)] md:overflow-y-auto self-start">
        <GroupSidbarWrapper />
      </div>
    </div>
  );
}

export default Page;

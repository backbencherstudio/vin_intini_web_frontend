"use client";
import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { useGetProfileTimelineQuery } from "@/feature/slice/post/postSlice";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
} from "@/feature/slice/user/userSlice";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import CreatePostDialog from "./CreatePostDialog";
import ProfileComment from "./ProfileComment";
import { ProfileTabs } from "./ProfileTabs";
import ProfileTimelinePost from "./ProfileTimelinePost";

function ProfilePostList() {
  const { id } = useParams();

  const profileQuery = useGetProfileByIdQuery(id ?? "", { skip: !id });
  const myProfileQuery = useGetMyProfileQuery("user", { skip: Boolean(id) });
  const { data: userProfile } = id ? profileQuery : myProfileQuery;
  const profileFilter = !userProfile?.data?.is_own_profile
    ? [{ id: 1, name: "Post" }]
    : [
        { id: 1, name: "Post" },
        { id: 2, name: "Comments" },
      ];
  const [activeFilter, setActiveFilter] = useState("Post");
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);

  useEffect(() => {
    if (!profileFilter.some((filter) => filter.name === activeFilter)) {
      setActiveFilter(profileFilter[0]?.name ?? "");
    }
  }, [activeFilter, profileFilter]);

  const handleFilterChange = (filterId: number) => {
    const selectedFilter = profileFilter.find(
      (filter) => filter.id === filterId,
    );
    if (selectedFilter) {
      setActiveFilter(selectedFilter.name);
    }
  };

  const targetUserId = userProfile?.user?.id || userProfile?.data?.id;
  const isOwnProfile = Boolean(userProfile?.data?.is_own_profile);
  const resolvedUserId = id ? id : targetUserId;
  const { data: timelineData } = useGetProfileTimelineQuery(
    {
      userId: resolvedUserId,
      query: "page=1&per_page=10",
    },
    { skip: !resolvedUserId },
  );
  const posts = Array.isArray(timelineData?.data) ? timelineData.data : [];

  return (
    <section className="py-5 border-b border-borderColor">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <h2 className="text-lg md:text-xl font-semibold text-headerColor">
          Activity
        </h2>

        {isOwnProfile && posts.length > 0 && (
          <button
            type="button"
            onClick={() => setIsCreatePostOpen(true)}
            className={`${BUTTON_STYLES.primary} px-4! py-1.5! text-xs! sm:text-sm!`}
          >
            Create a post
          </button>
        )}
      </div>
      <div>
        <ProfileTabs
          filterCategories={profileFilter}
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
        />
      </div>
      <div className="mt-3">
        {activeFilter === "Post" ? (
          <div>
            <ProfileTimelinePost userId={targetUserId} />
          </div>
        ) : (
          <div>
            <ProfileComment />
          </div>
        )}
      </div>

      {targetUserId && activeFilter === "Post" && posts.length > 2 && (
        <div className="mt-4 border-t border-borderColor/80 pt-3 text-center">
          <Link
            href={`/mu/profile/${targetUserId}/posts`}
            className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-descriptionColor hover:text-primaryColor transition-colors"
          >
            <span>Show all posts</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {isCreatePostOpen && (
        <CreatePostDialog
          isOpen={isCreatePostOpen}
          setIsOpen={setIsCreatePostOpen}
        />
      )}
    </section>
  );
}

export default ProfilePostList;

import ReportDialog from "@/components/reusable/ReportDialog";
import RootDialog from "@/components/reusable/RootDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSendRequestMutation } from "@/feature/slice/connect/connectSlice";
import { useFollowIndustryMutation } from "@/feature/slice/jobs/industrySlice";
import { useToggleSavePostMutation } from "@/feature/slice/post/likeSlice";
import {
  resetPostComposeState,
  setCommentControl,
  setPostType,
  setPostVisibility,
} from "@/feature/slice/postCompose/postComposeSlice";
import {
  useGetProfileByIdQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import { PostFeedType } from "@/lib/type";
import { Bookmark, BookmarkCheck, Flag, MoreVertical } from "lucide-react";
import {
  DeleteIcon,
  PencileIcon,
  UserBanIcon,
} from "@/public/svgIcons/Icons";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import DeleteGroup from "../group/DeleteGroup";
import GroupPostCreateDialog from "../group/GroupPostCreateDialog";
import GroupUserBanDialog from "../group/GroupUserBanDialog";
import PostAccessModal from "./PostAccessModal";
import PostGroupListModal from "./PostGroupListModal";
import PostModal from "./PostModal";
type PostCardProps = {
  post?: PostFeedType;
  meta?: any;
};
function PostAction({ post, meta }: PostCardProps) {
  const { can_edit, media, can_delete, relationship_status, user, industry } =
    post || {};
  const { id: userId } = user || {};
  const { data: currentProfileData } = useGetUserProfileQuery("profile");
  const currentUserId = currentProfileData?.user?.id;
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [isGroupEdited, setIsGroupEdited] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [action_label, setActionLabel] = useState("Connect");
  const dispatch = useDispatch();
  const { postType } = useSelector((state: any) => state.postCompose);
  const [sendRequest, { isLoading }] = useSendRequestMutation();
  const [followIndustry, { isLoading: isFollowingIndustry }] =
    useFollowIndustryMutation();
  const { data: userProfile } = useGetProfileByIdQuery(userId);
  const handleSetPostType = (type: string) => {
    dispatch(setPostType(type as any));
  };
  const [isBanUser, setIsBanUser] = useState(false);
  const [isIndustryFollowing, setIsIndustryFollowing] = useState(
    Boolean(industry?.is_following),
  );

  useEffect(() => {
    setIsIndustryFollowing(Boolean(industry?.is_following));
  }, [industry?.is_following]);

  // null until the member toggles; then the server's answer wins over the feed's flag.
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const isSaved = savedOverride ?? Boolean(post?.saved_by_me);
  const [toggleSavePost, { isLoading: isSaving }] = useToggleSavePostMutation();

  const handleToggleSave = async () => {
    if (!post?.id || isSaving) return;

    try {
      const result = await toggleSavePost({ postId: post.id }).unwrap();
      const saved = Boolean(result?.data?.saved);
      setSavedOverride(saved);
      if (!saved) {
        // Lets the Saved Posts list drop this card without a reload.
        window.dispatchEvent(
          new CustomEvent("post-unsaved", { detail: { postId: post.id } }),
        );
      }
      toast.success(saved ? "Post saved" : "Removed from saved posts");
    } catch (error: any) {
      toast.error(
        error?.data?.message || "Could not update saved posts. Please try again.",
      );
    }
  };

  const handleFollowIndustry = async () => {
    if (!industry?.id || isFollowingIndustry) return;

    const nextFollowingState = !isIndustryFollowing;

    try {
      await followIndustry({ id: industry.id }).unwrap();
      setIsIndustryFollowing(nextFollowingState);
      toast.success(
        nextFollowingState
          ? "Following industry successfully!"
          : "Unfollowed industry successfully!",
      );
    } catch (error: any) {
      toast.error(
        error?.data?.message || "Failed to follow industry. Please try again.",
      );
    }
  };

  const handleConnect = async () => {
    const payload = {
      user_id: user.id,
    };

    try {
      const result = await sendRequest({ payload }).unwrap();
      toast.success(result.message || "Connection request sent!");
      setActionLabel("Sent request");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to send connection request.");
    }
  };

  const isRequestSent = (() => {
    const actionLabel = (
      userProfile?.data?.connection_status?.action_label || ""
    )
      .toString()
      .toLowerCase();

    return (
      actionLabel === "pending" || String(relationship_status) === "pending"
    );
  })();

  return (
    <div className="swiper-no-swiping relative z-20 shrink-0">
      <div className="flex items-center relative gap-1.5">
        {industry && !can_edit && !can_delete && (
          <button
            type="button"
            onClick={handleFollowIndustry}
            disabled={isFollowingIndustry}
            className="h-7 text-nowrap cursor-pointer rounded-full border px-3 text-sm font-medium transition-all duration-200 hover:border-buttonColor hover:bg-buttonColor hover:text-whiteColor disabled:cursor-not-allowed disabled:border-borderColor disabled:bg-bgColor disabled:text-grayColor1"
          >
            {isFollowingIndustry
              ? "Updating..."
              : isIndustryFollowing
                ? "Unfollow"
                : "Follow"}
          </button>
        )}
        {!industry &&
          ((relationship_status === "not_connected" &&
            !meta?.is_own_profile &&
            !meta?.is_connected) ||
            isRequestSent) && (
            <button
              onClick={handleConnect}
              disabled={
                isLoading || action_label !== "Connect" || isRequestSent
              }
              type="button"
              className={`h-7 disabled:bg-bgColor text-nowrap disabled:cursor-not-allowed disabled:tracking-normal disabled:text-grayColor1 disabled:border-0  rounded-full border px-3 text-sm font-medium transition-all duration-200 hover:shadow-md cursor-pointer 
             hover:border-buttonColor hover:bg-buttonColor hover:text-whiteColor
               
            `}
            >
              {isLoading
                ? "Sending..."
                : isRequestSent
                  ? "Request sent"
                  : action_label}
            </button>
          )}
        {(Boolean(post?.id && currentUserId) ||
          can_edit ||
          can_delete ||
          meta?.is_creator ||
          meta?.is_own_profile ||
          Boolean(
            post?.id &&
              currentUserId &&
              Number(currentUserId) !== Number(userId),
          )) && (
          <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="relative z-20 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-headerColor transition-colors focus:outline-0"
                aria-label="Open post actions"
              >
                <MoreVertical className="h-4.5 w-4.5 pointer-events-none" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-44 bg-white border border-gray-200 rounded-xl shadow-lg p-1.5 space-y-0.5"
            >
              {Boolean(post?.id && currentUserId) && (
                <DropdownMenuItem
                  disabled={isSaving}
                  onSelect={(event) => {
                    event.preventDefault();
                    setMenuOpen(false);
                    handleToggleSave();
                  }}
                  className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 text-nowrap"
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-4 w-4 text-primaryColor shrink-0" />
                  ) : (
                    <Bookmark className="h-4 w-4 text-gray-600 shrink-0" />
                  )}
                  {isSaved ? "Unsave post" : "Save post"}
                </DropdownMenuItem>
              )}
              {post?.visibility === "groups" && can_edit && (
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    setMenuOpen(false);
                    setIsGroupEdited(true);
                  }}
                  className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 text-nowrap"
                >
                  <PencileIcon />
                  Edit post
                </DropdownMenuItem>
              )}
              {post?.visibility !== "groups" &&
                Boolean(can_edit || meta?.is_own_profile) && (
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    setMenuOpen(false);
                    if (post?.visibility) {
                      dispatch(
                        setPostVisibility(
                          post.visibility === "groups"
                            ? "group"
                            : (post.visibility as any),
                        ),
                      );
                    }
                    if (post?.who_can_comment) {
                      dispatch(setCommentControl(post.who_can_comment as any));
                    }
                    setIsEdited(true);
                  }}
                  className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 text-nowrap"
                >
                  <PencileIcon />
                  Edit post
                </DropdownMenuItem>
              )}
              {post?.visibility === "groups" &&
                meta?.is_creator &&
                !post?.can_edit && (
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      setMenuOpen(false);
                      setIsBanUser(true);
                    }}
                    className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 text-nowrap"
                  >
                    <UserBanIcon /> Ban User
                  </DropdownMenuItem>
                )}
              {Boolean(
                post?.id &&
                  !can_edit &&
                  !meta?.is_own_profile &&
                  (Boolean(currentUserId) && Number(currentUserId) !== Number(userId)),
              ) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      setMenuOpen(false);
                      setReportOpen(true);
                    }}
                    className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 text-nowrap"
                  >
                    <Flag className="h-4 w-4 text-gray-600 shrink-0" />
                    Report post
                  </DropdownMenuItem>
                </>
              )}
              {/* Destructive action last, set apart and in red. */}
              {Boolean(can_delete || meta?.is_creator || meta?.is_own_profile) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      setMenuOpen(false);
                      setIsDeleted(true);
                    }}
                    className="cursor-pointer flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-redColor hover:bg-red-50 focus:bg-red-50 focus:text-redColor text-nowrap"
                  >
                    <DeleteIcon />
                    Delete post
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {post?.id && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          reportableType="post"
          reportableId={post.id}
          targetTitle={user?.name ? `Post by ${user.name}` : `Post #${post.id}`}
          targetSubtitle={
            post?.description
              ? String(post.description).replace(/<[^>]*>/g, "").slice(0, 100)
              : undefined
          }
          ownerName={user?.name}
          canBlockOwner={Boolean(
            userId &&
              (Boolean(currentUserId) && Number(currentUserId) !== Number(userId)),
          )}
        />
      )}
      {isBanUser && (
        <GroupUserBanDialog open={isBanUser} setOpen={setIsBanUser} />
      )}
      {isDeleted && (
        <DeleteGroup
          open={isDeleted}
          setOpen={setIsDeleted}
          groupId={meta?.group_id || post?.group?.id}
          postId={post?.id}
          isIndustryPost={Boolean(industry)}
        />
      )}
      {isEdited && (
        <RootDialog
          open={isEdited}
          setOpen={(open) => {
            if (!open) {
              dispatch(resetPostComposeState());
            }
            setIsEdited(open);
          }}
        >
          {postType == "Post_write" ? (
            <PostModal
              setOpen={setIsEdited}
              setPostType={handleSetPostType}
              postData={post}
            />
          ) : postType == "post_access" ? (
            <PostAccessModal postData={post} setPostType={handleSetPostType} />
          ) : (
            <PostGroupListModal
              postData={post}
              setPostType={handleSetPostType}
            />
          )}
        </RootDialog>
      )}
      {isGroupEdited && (
        <GroupPostCreateDialog
          open={isGroupEdited}
          groupId={post?.group?.id}
          setOpen={setIsGroupEdited}
          postData={post}
        />
      )}
    </div>
  );
}

export default PostAction;

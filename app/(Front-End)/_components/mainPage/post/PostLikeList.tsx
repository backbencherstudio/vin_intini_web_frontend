import { useGetLikeListQuery } from "@/feature/slice/post/likeSlice";
import LikesListModal from "./LikesListModal";

function PostLikeList({
  open,
  setOpen,
  postId,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  postId: string | number;
}) {
  return (
    <LikesListModal
      open={open}
      setOpen={setOpen}
      title="Post Likes"
      targetNoun="post"
      entityId={postId}
      useQueryHook={useGetLikeListQuery}
    />
  );
}

export default PostLikeList;

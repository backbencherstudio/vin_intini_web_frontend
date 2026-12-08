import { useGetCommentLikeListByPostIdQuery } from "@/feature/slice/post/likeSlice";
import LikesListModal from "./LikesListModal";

function CommentLikeList({
  open,
  setOpen,
  commentId,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  commentId: string | number;
}) {
  return (
    <LikesListModal
      open={open}
      setOpen={setOpen}
      title="Comment Likes"
      targetNoun="comment"
      entityId={commentId}
      useQueryHook={useGetCommentLikeListByPostIdQuery}
    />
  );
}

export default CommentLikeList;

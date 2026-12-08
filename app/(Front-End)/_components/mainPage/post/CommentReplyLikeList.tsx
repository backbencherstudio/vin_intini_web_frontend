import { useReplyLikeListQuery } from "@/feature/slice/post/likeSlice";
import LikesListModal from "./LikesListModal";

function CommentReplyLikeList({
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
      title="Reply Likes"
      targetNoun="reply"
      entityId={commentId}
      useQueryHook={useReplyLikeListQuery}
    />
  );
}

export default CommentReplyLikeList;

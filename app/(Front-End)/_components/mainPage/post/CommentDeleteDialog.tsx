"use client";

import RootDialog from "@/components/reusable/RootDialog";
import { useDeleteCommentMutation } from "@/feature/slice/post/commentSlice";
import { useDeletePostMutation } from "@/feature/slice/post/postSlice";
import { DeleteIcon } from "@/public/svgIcons/Icons";
import toast from "react-hot-toast";

function CommentDeleteDialog({
  open,
  setOpen,
  commentId,
  onDeleted,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  commentId?: number;
  onDeleted?: (commentId: number) => void;
}) {
  const [deleteComment, { isLoading }] = useDeleteCommentMutation();
  const handleDeletePost = async () => {
    try {
      const response = await deleteComment(commentId ?? "").unwrap();
      toast.success(response?.message || "Comment deleted successfully");
      setOpen(false);
      if (commentId != null) {
        onDeleted?.(commentId);
      }
    } catch (error) {
      console.error("Failed to delete comment:", error);
      toast.error(error?.data?.message || "Failed to delete comment");
    }
  };
  return (
    <RootDialog open={open} setOpen={setOpen}>
      <div className="md:p-6 p-4">
        <div className="text-center flex flex-col items-center justify-center">
          <div className="flex justify-center items-center w-18 h-18 rounded-full bg-bgColor border border-borderColor/20 ">
            <DeleteIcon className="w-6 h-6 text-redColor" />
          </div>
          <div className="mt-4">
            <h2 className="text-lg font-semibold text-headerColor">
              Delete Comment
            </h2>
            <p className="text-sm text-descriptionColor leading-[140%] mt-1">
              Are you sure you want to delete the comment? Connection of these
              group no longer be able see the comment in this group!
            </p>
          </div>
          <div className="flex mt-6 items-center justify-center gap-3">
            <button
              className="px-6 rounded-full py-2 cursor-pointer  text-base font-semibold text-descriptionColor transition-all hover:bg-bgLightColor hover:shadow active:scale-95"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              className="px-6 rounded-full bg-redColor py-2 cursor-pointer disabled:bg-bgColor disabled:cursor-not-allowed disabled:text-grayColor1 text-base font-semibold text-white transition-all hover:bg-red-600 active:scale-95"
              onClick={handleDeletePost}
              disabled={isLoading}
            >
              {isLoading ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </div>
    </RootDialog>
  );
}

export default CommentDeleteDialog;

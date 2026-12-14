import RootDialog from "@/components/reusable/RootDialog";
import { UserMinusIcon } from "@/public/svgIcons/Icons";

function UserUnfollowDialog({
  open,
  setOpen,
  userName,
  onConfirm,
  isLoading = false,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  userName?: string;
  onConfirm: () => void;
  isLoading?: boolean;
}) {
  const name = userName?.trim() || "this member";

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel={`Unfollow ${name}`}
      className="sm:max-w-md"
    >
      <div className="md:p-6 p-4">
        <div className="text-center flex flex-col items-center justify-center">
          <div className="flex justify-center items-center w-18 h-18 rounded-full bg-bgColor border border-borderColor/20 ">
            <UserMinusIcon className="w-6 h-6 text-descriptionColor" />
          </div>
          <div className="mt-4">
            <h2 className="text-lg font-semibold text-headerColor">
              Unfollow {name}?
            </h2>
            <p className="text-sm text-descriptionColor leading-[140%] mt-1">
              You will stop seeing their posts in your feed. They won&apos;t be
              notified, and if you are connected you stay connected.
            </p>
          </div>
          <div className="flex mt-6 items-center justify-center gap-3">
            <button
              type="button"
              className="px-6 rounded-full border border-borderColor py-2 cursor-pointer  text-base font-semibold text-descriptionColor transition-all hover:bg-bgLightColor hover:shadow active:scale-95"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onConfirm}
              className="px-6 rounded-full bg-primaryColor py-2 cursor-pointer  text-base font-semibold text-white transition-all hover:bg-[#008c99] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Unfollowing..." : "Unfollow"}
            </button>
          </div>
        </div>
      </div>
    </RootDialog>
  );
}

export default UserUnfollowDialog;

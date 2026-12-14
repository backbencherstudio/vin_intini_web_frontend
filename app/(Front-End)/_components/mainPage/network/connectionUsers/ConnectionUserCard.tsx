import { mutualConnectionsLabel } from "@/lib/utils";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { useSendRequestMutation } from "@/feature/slice/connect/connectSlice";
import { ConnectionRequestType } from "@/lib/type";
import emptyImage from "@/public/empty_user.jpg";
import coverImage from "@/public/images/feature-img.jpg";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

function ConnectionUserCard({
  profile,
  isPendingSent,
}: {
  profile: ConnectionRequestType;
  isPendingSent?: boolean;
}) {
  const { user, mutual_connections_count, is_connectable, action_label } =
    profile;

  const [requestSent, setRequestSent] = useState<any>();
  const [sendRequest, { isLoading }] = useSendRequestMutation();

  useEffect(() => {
    if (isPendingSent === false && requestSent) {
      setRequestSent(null);
    }
  }, [isPendingSent, requestSent]);

  const isCurrentlyPending =
    isPendingSent !== undefined
      ? isPendingSent
      : requestSent?.status === "pending";

  const handleConnect = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const payload = {
      user_id: user.id,
    };

    try {
      const result = await sendRequest({ payload }).unwrap();

      toast.success(result.message || "Connection request sent!");
      setRequestSent(result.data);
    } catch (error) {
      console.error("Error sending connection request:", error);
      toast.error("Failed to send connection request.");
    }
  };



  return (
    <div>
      <article className="relative overflow-hidden group rounded-md hover:bg-lightGreenColor/20 hover:border-lightGreenColor hover:shadow-lg transition-all duration-200 flex flex-col h-full justify-between border border-borderColor bg-white">
        <div className="">
          <Image
            src={user?.cover_image_url || coverImage}
            alt="profile cover"
            width={650}
            height={150}
            className="h-18 w-full object-cover"
          />
          <div>
            <div className="-mt-10 h-18 w-18 overflow-hidden mx-auto rounded-full border-2 border-white bg-gray-100">
              <Image
                src={user?.profile_image_url || emptyImage}
                alt={user?.name}
                width={150}
                height={150}
                className="h-full group-hover:scale-110 transition-transform duration-200 w-full object-cover"
              />
            </div>
            <div className="text-center px-1">
              <Link
                href={`/mu/profile/${user?.username}`}
                className="mt-3 line-clamp-2  text-base font-semibold leading-[1.2] text-headerColor after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-primaryColor"
              >
                {user?.name}{" "}
                <VerifiedBadge
                  show={user?.has_verified_badge}
                  className="h-3.5 w-3.5"
                />
              </Link>
              <p className="mt-1.5 line-clamp-3  text-[14px] leading-[1.2] text-descriptionColor">
                {user?.title}
              </p>
            </div>
          </div>
        </div>
        <div className="px-3  pb-3">
          {mutual_connections_count > 0 && (
            <div className="mt-4 flex items-center gap-1 text-[11px] text-descriptionColor">
              <Image
                src={
                  profile?.mutual_connections[0]?.profile_image_url ||
                  emptyImage
                }
                alt="mutual"
                width={50}
                height={50}
                className="h-5 w-5 rounded-full object-cover"
              />
              <span className="truncate">
                {mutualConnectionsLabel(mutual_connections_count)}
              </span>
            </div>
          )}

          <div className="flex justify-center">
            <button
              type="button"
              onClick={(e) => handleConnect(e)}
              disabled={
                isLoading ||
                (!is_connectable && !isCurrentlyPending) ||
                isCurrentlyPending
              }
              className={`${BUTTON_STYLES.primary} relative z-10 mt-3 bg-white disabled:cursor-not-allowed disabled:border-borderColor disabled:bg-bgColor disabled:text-grayColor1 disabled:hover:shadow-none`}
            >
              {isCurrentlyPending
                ? "Request Send"
                : !is_connectable
                  ? action_label
                  : isLoading
                    ? "Sending..."
                    : "Connect"}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

export default ConnectionUserCard;

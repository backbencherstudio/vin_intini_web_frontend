"use client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
} from "@/feature/slice/user/userSlice";
import { PencileIcon } from "@/public/svgIcons/Icons";
import { useEffect, useRef, useState } from "react";
import ProfileAboutUpdateForm from "./ProfileAboutUpdateForm";

function ProfileAbout({ userId }: { userId?: string }) {
  const [isNotify, setIsNotify] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  const profileQuery = useGetProfileByIdQuery(userId ?? "", {
    skip: !userId,
  });
  const myProfileQuery = useGetMyProfileQuery("profile", {
    skip: Boolean(userId),
  });
  const { data, isLoading } = userId ? profileQuery : myProfileQuery;

  const aboutText = (
    data?.data?.about ||
    data?.user?.profile?.about ||
    ""
  ).trim();

  useEffect(() => {
    const el = textRef.current;
    if (!el || isExpanded) return;

    const checkOverflow = () => {
      setHasOverflow(el.scrollHeight > el.clientHeight + 2);
    };

    checkOverflow();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [aboutText, isExpanded]);

  if (isLoading) {
    return (
      <section className="py-5 border-b border-borderColor space-y-3">
        <Skeleton className="w-28 h-5 bg-gray-200" />
        <Skeleton className="w-full h-4 bg-gray-200" />
        <Skeleton className="w-4/5 h-4 bg-gray-200" />
      </section>
    );
  }

  return (
    <section className="py-5 border-b border-borderColor">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg md:text-xl font-semibold text-headerColor">
          About
        </h2>

        {data?.data?.is_own_profile && (
          <button
            type="button"
            aria-label="Edit about"
            onClick={() => setIsNotify(true)}
            className="cursor-pointer rounded-full p-1.5 text-headerColor hover:bg-bgLightColor hover:text-primaryColor transition-colors"
          >
            <PencileIcon className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="text-sm sm:text-base text-descriptionColor leading-[160%]">
        {!aboutText ? (
          "No about information available."
        ) : (
          <>
            <p
              ref={textRef}
              className={`whitespace-pre-line ${!isExpanded ? "line-clamp-4" : ""}`}
            >
              {aboutText}
            </p>
            {(hasOverflow || isExpanded) && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="mt-1 inline-block cursor-pointer select-none font-semibold text-primaryColor hover:underline"
              >
                {isExpanded ? "see less" : "see more"}
              </button>
            )}
          </>
        )}
      </div>

      {isNotify && (
        <ProfileAboutUpdateForm
          open={isNotify}
          setOpen={setIsNotify}
          initialAbout={
            data?.data?.about ||
            data?.user?.profile?.about ||
            ""
          }
        />
      )}
    </section>
  );
}

export default ProfileAbout;

"use client";
import RootDialog from "@/components/reusable/RootDialog";
import ImageManipulatorDialog from "@/components/reusable/ImageManipulatorDialog";
import {
  useGetViewByIdGroupQuery,
  useGroupLogoUpdateMutation,
  useJoinGroupMutation,
} from "@/feature/slice/group/groupSlice";
import logoPreview from "@/public/images/company-logo-1.png";
import coverPreview from "@/public/images/cover imager.png";
import {
  EditeSquareIcon,
  GroupUserIcon,
  LogoutIcon,
  NotificationIcon,
} from "@/public/svgIcons/Icons";

import Error from "@/components/reusable/Error";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import ReportDialog from "@/components/reusable/ReportDialog";
import { Expand, Flag, Globe, Loader2, Lock, Pencil, ShieldAlert } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import ProfilePhotoViewerDialog, {
  ProfilePhotoMode,
} from "../profile/ProfilePhotoViewerDialog";
import CreateGroupForm from "./GroupCreateModal";
import GroupLeaveDialog from "./GroupLeaveDialog";
import GroupNotifySetting from "./GroupNotifySetting";

interface GroupHeroSectionProps {
  groupId: string;
  activeTab?: "post" | "about";
  setActiveTab?: (tab: "post" | "about") => void;
}

function GroupHeroSection({
  groupId,
  activeTab = "post",
  setActiveTab,
}: GroupHeroSectionProps) {
  const [isleaved, setILeaved] = useState(false);
  const [isNotify, setIsNotify] = useState(false);
  const [isEdite, setIsEdite] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [heroCoverPreview, setHeroCoverPreview] = useState<string | null>(null);
  const [heroLogoPreview, setHeroLogoPreview] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<"cover_photo" | "logo" | null>(
    null,
  );
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState<string>("group-image");
  const coverInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [photoViewerMode, setPhotoViewerMode] =
    useState<ProfilePhotoMode | null>(null);
  const { data, isLoading, isError } = useGetViewByIdGroupQuery({
    id: groupId,
  });
  const [joinGroupMutation, { isLoading: isJoining }] = useJoinGroupMutation();
  const [groupImageUpdate] = useGroupLogoUpdateMutation();
  const { data: myData } = useGetUserProfileQuery("me");
  const groupData = data?.data?.group;

  const isMember = Boolean(data?.data?.is_current_user_member);
  // A suspended group is frozen: nobody can edit it until it is restored.
  const isSuspendedGroup = Boolean((data?.data?.moderation as { is_suspended?: boolean } | undefined)?.is_suspended);
  const IsAdmin =
    !isSuspendedGroup &&
    (Boolean(data?.data?.is_current_user_admin) ||
      groupData?.creator?.id === myData?.user?.id);
  const isPrivate = groupData?.type === "private";
  const isCreator = Boolean(myData?.user?.id) && groupData?.creator?.id === myData?.user?.id;
  // Only the creator can still open a suspended group; they are shown why.
  const moderation = data?.data?.moderation as
    | { is_suspended?: boolean; suspension_reason?: string | null }
    | undefined;
  const isSuspended = Boolean(moderation?.is_suspended);
  const displayName = groupData?.name || "Group Name";
  const displayCoverSrc = heroCoverPreview ?? groupData?.cover_photo_url ?? null;
  const displayLogoSrc = heroLogoPreview ?? groupData?.logo_url ?? null;

  const openCropperWithFile = (
    file: File | undefined,
    field: "cover_photo" | "logo",
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be 5MB or less.");
      return;
    }
    setCropTarget(field);
    setCropImageSrc(URL.createObjectURL(file));
    setCropFileName(file.name);
  };

  const openCropperForField = (field: "cover_photo" | "logo") => {
    const existingSrc =
      field === "cover_photo" ? displayCoverSrc : displayLogoSrc;

    if (existingSrc) {
      setCropTarget(field);
      setCropImageSrc(existingSrc);
      setCropFileName(
        field === "cover_photo" ? "group-cover" : "group-photo",
      );
      return;
    }

    if (field === "cover_photo") {
      coverInputRef.current?.click();
    } else {
      logoInputRef.current?.click();
    }
  };

  const handleApplyCroppedGroupMedia = async (
    file: File,
    previewUrl: string,
    field: "cover_photo" | "logo",
  ) => {
    const setPreview =
      field === "cover_photo" ? setHeroCoverPreview : setHeroLogoPreview;

    setPreview(previewUrl);
    const payload = new FormData();
    payload.append(field, file);

    try {
      await groupImageUpdate({ groupId, payload }).unwrap();
      toast.success(
        field === "cover_photo"
          ? "Group cover photo updated successfully."
          : "Group photo updated successfully.",
      );
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update group image.");
      throw error;
    } finally {
      setPreview(null);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleJoinGroup = async () => {
    if (!groupId || isJoining || isPrivate) return;
    try {
      const res = await joinGroupMutation({
        group_id: Number(groupId),
      }).unwrap();
      toast.success(
        res?.message || res?.data?.message || "Joined group successfully!",
      );
    } catch (err: any) {
      toast.error(
        err?.data?.message || err?.message || "Failed to join group.",
      );
    }
  };

  if (isError) {
    return <Error />;
  }

  return (
    <section>
      {isSuspended && (
        <div role="status" className="mb-3 flex gap-3 rounded-md border border-red-200 bg-red-50 p-3.5 text-sm text-red-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">This group has been suspended by Mind Unite Trust &amp; Safety</p>
            <p className="mt-0.5 text-red-800">
              It is hidden from members together with its posts. Nobody can join, post, invite or edit it until it is restored.
              {moderation?.suspension_reason ? (
                <>
                  {" "}
                  <span className="font-medium">Reason:</span> {moderation.suspension_reason}
                </>
              ) : null}
            </p>
            <p className="mt-1 text-xs text-red-700">If you believe this is a mistake, please contact support.</p>
          </div>
        </div>
      )}
      <div className="relative h-36 sm:h-44 md:h-48 w-full bg-linear-to-r rounded-md from-cyan-100 to-blue-200">
        {isLoading ? (
          <Skeleton className="w-full h-full bg-gray-200 rounded-md" />
        ) : (
          <button
            type="button"
            onClick={() => setPhotoViewerMode("cover")}
            aria-label="View cover photo"
            className="group relative block w-full h-full rounded-md overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor"
          >
            <Image
              src={displayCoverSrc || coverPreview}
              unoptimized={Boolean(displayCoverSrc)}
              className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.01]"
              alt={`${displayName} cover photo`}
              width={1200}
              height={400}
            />
            <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/15" />
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 hidden sm:inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100">
              <Expand className="h-3.5 w-3.5" />
              View cover
            </span>
          </button>
        )}
        <input
          type="file"
          ref={coverInputRef}
          accept=".jpg,.jpeg,.png,.webp,image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            openCropperWithFile(file, "cover_photo");
          }}
        />
        {!isLoading && IsAdmin && (
          <button
            type="button"
            aria-label="Edit group cover photo"
            onClick={(e) => {
              e.stopPropagation();
              openCropperForField("cover_photo");
            }}
            className="absolute top-3 right-3 z-10 cursor-pointer p-1.5 rounded-full bg-primaryColor shadow-sm hover:opacity-90 transition-opacity"
          >
            <EditeSquareIcon className="text-whiteColor" />
          </button>
        )}

        {/* Floating Logo Box */}
        <div className="flex px-3 sm:px-4 justify-between items-start gap-2 w-full">
          <div className="-mt-10 sm:-mt-12 relative z-10 border-2 sm:border-[3px] border-white h-20 w-20 sm:h-24 sm:w-24 bg-bgLightColor rounded-md shadow-sm flex items-center justify-center shrink-0">
            {isLoading ? (
              <Skeleton className="w-full h-full bg-gray-200 rounded-md" />
            ) : (
              <button
                type="button"
                onClick={() => setPhotoViewerMode("profile")}
                aria-label="View group logo"
                className="group relative w-full h-full rounded-md overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor"
              >
                <Image
                  src={displayLogoSrc || logoPreview}
                  unoptimized={Boolean(displayLogoSrc)}
                  className="w-full h-full object-cover transition-all duration-200 group-hover:brightness-90"
                  alt={`${displayName} logo`}
                  width={96}
                  height={96}
                />
              </button>
            )}
            <input
              type="file"
              ref={logoInputRef}
              accept=".jpg,.jpeg,.png,.webp,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                openCropperWithFile(file, "logo");
              }}
            />
            {!isLoading && IsAdmin && (
              <button
                type="button"
                aria-label="Edit group photo"
                onClick={(e) => {
                  e.stopPropagation();
                  openCropperForField("logo");
                }}
                className="absolute -bottom-1 -right-1 z-10 bg-primaryColor p-1 rounded-full cursor-pointer shadow-sm hover:opacity-90 transition-opacity"
              >
                <EditeSquareIcon className="text-whiteColor" />
              </button>
            )}
          </div>
          {data?.data?.is_current_user_member && !isSuspendedGroup && (
            <div className="flex items-center gap-4 sm:gap-6 pt-2">
              <button
                type="button"
                aria-label="notify-open"
                onClick={() => setIsNotify(true)}
                className="cursor-pointer"
              >
                <NotificationIcon />
              </button>
              {!IsAdmin ? (
                <button
                  type="button"
                  aria-label="leave-group"
                  title="Leave Group"
                  onClick={() => setILeaved(true)}
                  className="cursor-pointer text-red-500 flex items-center justify-center"
                >
                  <LogoutIcon className="text-red-500" />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="edit-group"
                  title="Edit Group"
                  onClick={() => setIsEdite(true)}
                  className="cursor-pointer text-descriptionColor hover:text-primaryColor transition-colors flex items-center justify-center"
                >
                  <Pencil className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="mt-13 sm:mt-15 border-b border-borderColor pb-5">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-full bg-gray-200" />
            <Skeleton className="h-4 w-[70%] bg-gray-200" />
            <Skeleton className="h-4 w-[35%] bg-gray-200" />
            <Skeleton className="h-4 w-[25%] bg-gray-200" />
            <Skeleton className="h-9 w-32 rounded-full bg-gray-200 mt-2" />
          </div>
        ) : (
          <>
            <h4 className="text-lg font-semibold text-headerColor leading-[150%]">
              {groupData?.name || "Group Name"}
            </h4>
            <p className="text-sm md:text-base text-descriptionColor leading-[160%] line-clamp-2">
              {groupData?.description || "No description available."}
            </p>
            <div className="flex items-center gap-2.5 mt-2 text-grayColor1">
              <GroupUserIcon />
              <p className="text-sm">
                {groupData?.members_count || 0} members
              </p>
            </div>

            <div className="flex items-center gap-2 mt-1.5 text-grayColor1 text-sm">
              {isPrivate ? (
                <Lock className="w-4 h-4 text-grayColor1" />
              ) : (
                <Globe className="w-4 h-4 text-grayColor1" />
              )}
              <span>{isPrivate ? "Private Group" : "Public Group"}</span>
            </div>

            {/* Navigation Tabs (Post & About) and Group Actions */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {/* Post & About Tabs */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab?.("post")}
                  className={`px-5 py-1.5 rounded-full text-sm font-semibold cursor-pointer ${
                    activeTab === "post"
                      ? "bg-primaryColor text-white"
                      : "bg-white border border-borderColor text-descriptionColor hover:text-headerColor hover:bg-slate-50"
                  }`}
                >
                  Post
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab?.("about")}
                  className={`px-5 py-1.5 rounded-full text-sm font-semibold cursor-pointer ${
                    activeTab === "about"
                      ? "bg-primaryColor text-white"
                      : "bg-white border border-borderColor text-descriptionColor hover:text-headerColor hover:bg-slate-50"
                  }`}
                >
                  About
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
              {/* Join Group for non-members */}
              {!isMember && (
                isPrivate ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <button
                      type="button"
                      disabled
                      title="This is a private group. Joining requires an invitation from a member."
                      className="inline-flex items-center justify-center gap-2 px-5 py-1.5 rounded-full bg-slate-100 border border-slate-300 text-slate-400 text-sm font-medium cursor-not-allowed shadow-none w-fit"
                    >
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Join Group</span>
                    </button>

                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 rounded-md px-2.5 py-1 w-fit">
                      Private group &bull; Joining is only possible via invitation.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleJoinGroup}
                    disabled={isJoining}
                    className="inline-flex items-center justify-center gap-2 px-6 py-1.5 rounded-full bg-primaryColor hover:bg-[#008c99] text-white text-sm font-semibold shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed w-fit"
                  >
                    {isJoining ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Joining...</span>
                      </>
                    ) : (
                      <span>Join Group</span>
                    )}
                  </button>
                )
              )}
              {Boolean(myData?.user?.id) && !isCreator && groupData?.id && (
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  title="Report this group"
                  className="inline-flex items-center gap-1.5 rounded-full border border-borderColor bg-white px-3.5 py-1.5 text-sm font-medium text-descriptionColor hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
              </div>
            </div>
          </>
        )}
      </div>
      {photoViewerMode !== null && !isLoading && (
        <ProfilePhotoViewerDialog
          open={photoViewerMode !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setPhotoViewerMode(null);
          }}
          mode={photoViewerMode}
          onModeChange={setPhotoViewerMode}
          userName={displayName}
          profileSrc={groupData?.logo_url || logoPreview}
          coverSrc={groupData?.cover_photo_url || coverPreview}
          hasCustomProfile={Boolean(groupData?.logo_url)}
          hasCustomCover={Boolean(groupData?.cover_photo_url)}
          profileLabel="Group Logo"
          coverLabel="Cover Photo"
        />
      )}
      {reportOpen && groupData?.id && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          reportableType="group"
          reportableId={groupData.id}
          targetTitle={groupData.name}
          targetSubtitle={isPrivate ? "Private group" : "Public group"}
          ownerName={groupData?.creator ? `${groupData.creator.first_name ?? ""} ${groupData.creator.last_name ?? ""}`.trim() || undefined : undefined}
        />
      )}
      {isEdite && (
        <CreateGroupForm
          open={isEdite}
          setOpen={setIsEdite}
          groupData={groupData}
        />
      )}
      <RootDialog
        open={isleaved || isNotify}
        setOpen={isleaved ? setILeaved : setIsNotify}
        className=" max-w-150!"
      >
        {isleaved ? (
          <GroupLeaveDialog
            groupId={groupId}
            setIsNotify={setILeaved}
            redirectOnLeave={false}
          />
        ) : (
          <GroupNotifySetting
            groupId={groupId}
            groupNotification={data?.data?.notification_status}
            setIsNotify={setIsNotify}
          />
        )}
      </RootDialog>
      <ImageManipulatorDialog
        open={cropTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setCropTarget(null);
        }}
        imageSrc={cropImageSrc}
        mode={cropTarget === "cover_photo" ? "cover" : "logo"}
        title={
          cropTarget === "cover_photo"
            ? "Edit Group Cover Photo"
            : "Edit Group Photo"
        }
        apertureShape="rounded"
        fileName={cropFileName}
        onReplaceFile={(file) => {
          if (cropTarget) openCropperWithFile(file, cropTarget);
        }}
        onApply={async ({ file, previewUrl }) => {
          if (!cropTarget) return;
          await handleApplyCroppedGroupMedia(file, previewUrl, cropTarget);
        }}
      />
    </section>
  );
}

export default GroupHeroSection;

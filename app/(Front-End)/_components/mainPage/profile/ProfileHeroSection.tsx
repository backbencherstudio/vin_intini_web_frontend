"use client";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import ProfileHeroSkeleton from "@/components/reusable/All Skleton/ProfileHeroSkeleton";
import ImageManipulatorDialog from "@/components/reusable/ImageManipulatorDialog";
import RootDialog from "@/components/reusable/RootDialog";
import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import {
  useGetExperienceQuery,
} from "@/feature/slice/user/experienceSlice";
import { useGetStudyQuery } from "@/feature/slice/user/studySlice";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
  useProfileAboutUpdateMutation,
  useProfileImageUpdateMutation,
} from "@/feature/slice/user/userSlice";
import logoPreview from "@/public/empty_user.jpg";
import defaultCoverImage from "@/public/images/cover imager.png";
import {
  EditeSquareIcon,
  PencileIcon,
} from "@/public/svgIcons/Icons";
import Image from "next/image";
import { Expand, Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { MdWorkOutline } from "react-icons/md";
import { PiStudent } from "react-icons/pi";
import ProfileEducationForm from "./Education/ProfileEducationForm";
import ProfileConnectionAction from "./ProfileConnectionAction";
import ProfileNotFoundState from "./ProfileNotFoundState";
import ProfilePhotoViewerDialog, {
  ProfilePhotoMode,
} from "./ProfilePhotoViewerDialog";
import ProfileUpdateForm from "./ProfileUpdateForm";
import ExpreanceAddFrom from "./expreance/ExpreanceAddFrom";

function ProfileHeroSection({ userId }: { userId?: string }) {
  const profileQuery = useGetProfileByIdQuery(userId ?? "", {
    skip: !userId,
  });
  const myProfileQuery = useGetMyProfileQuery("profile", {
    skip: Boolean(userId),
  });
  const { data, isLoading, isError } = userId ? profileQuery : myProfileQuery;
  const [profileImageUpdate] = useProfileImageUpdateMutation();
  const [profileAboutUpdate, { isLoading: isUpdatingCurrent }] =
    useProfileAboutUpdateMutation();
  const [openEducationForm, setOpenEducationForm] = useState(false);
  const [openExperienceForm, setOpenExperienceForm] = useState(false);
  const [openSelectInstituteModal, setOpenSelectInstituteModal] =
    useState(false);
  const [openSelectExperienceModal, setOpenSelectExperienceModal] =
    useState(false);
  const [selectedInstituteId, setSelectedInstituteId] = useState<number | null>(
    null,
  );
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(
    null,
  );
  const profileData = data?.data || {};
  const isOwnProfile = Boolean(profileData?.is_own_profile && !userId);
  const { data: studyData } = useGetStudyQuery(undefined, {
    skip: !isOwnProfile,
  });
  const { data: experienceData } = useGetExperienceQuery(undefined, {
    skip: !isOwnProfile,
  });
  const existingStudies: any[] = Array.isArray(studyData?.data)
    ? studyData.data
    : [];
  const existingExperiences: any[] = Array.isArray(experienceData?.data)
    ? experienceData.data
    : [];
  const [isNotify, setIsNotify] = useState(false);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<
    "cover_image" | "profile_image" | null
  >(null);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState<string>("photo");
  const [photoViewerMode, setPhotoViewerMode] =
    useState<ProfilePhotoMode | null>(null);
  const coverImgRef = useRef<HTMLInputElement>(null);
  const profileImgRef = useRef<HTMLInputElement>(null);

  const coverImage = coverPreview ?? profileData?.cover_image_url ?? null;
  const profileImage =
    profilePreview ?? profileData?.profile_image_url ?? null;

  const displayName =
    [profileData?.first_name, profileData?.last_name]
      .filter(Boolean)
      .join(" ") || "MindUnite Member";

  const openCropperWithFile = (
    file: File | undefined,
    field: "cover_image" | "profile_image",
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    const maxBytes = 20 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error("Image size must be 20MB or less.");
      return;
    }
    setCropTarget(field);
    setCropImageSrc(URL.createObjectURL(file));
    setCropFileName(file.name);
  };

  const openCropperForField = (field: "cover_image" | "profile_image") => {
    const existingSrc =
      field === "cover_image"
        ? (coverPreview ?? profileData?.cover_image_url ?? null)
        : (profilePreview ?? profileData?.profile_image_url ?? null);

    if (existingSrc) {
      setCropTarget(field);
      setCropImageSrc(existingSrc);
      setCropFileName(
        field === "cover_image" ? "cover-photo" : "profile-photo",
      );
      return;
    }

    if (field === "cover_image") {
      coverImgRef.current?.click();
    } else {
      profileImgRef.current?.click();
    }
  };

  const handleApplyCroppedMedia = async (
    file: File,
    previewUrl: string,
    field: "cover_image" | "profile_image",
  ) => {
    const setPreview =
      field === "cover_image" ? setCoverPreview : setProfilePreview;

    setPreview(previewUrl);
    const formData = new FormData();
    formData.append(field, file);

    try {
      await profileImageUpdate(formData).unwrap();
      toast.success(
        field === "cover_image"
          ? "Cover photo updated successfully."
          : "Profile photo updated successfully.",
      );
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update profile image.");
      throw error;
    } finally {
      setPreview(null);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleCoverImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    openCropperWithFile(file, "cover_image");
  };

  const handleProfileImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    openCropperWithFile(file, "profile_image");
  };

  if (isLoading && !isError) {
    return (
      <div className="space-y-4">
        <ProfileHeroSkeleton />
      </div>
    );
  }

  if (isError || !data?.data) {
    return <ProfileNotFoundState />;
  }

  const professions: string[] = Array.isArray(profileData?.profession)
    ? profileData.profession.filter(Boolean)
    : [];
  const locationText = profileData?.country || "";

  const mutualCount = Number(profileData?.mutual_connections?.count || 0);
  const mutualPreview: Array<{
    id?: number;
    full_name?: string;
    profile_image_url?: string | null;
  }> = Array.isArray(profileData?.mutual_connections?.preview)
    ? profileData.mutual_connections.preview
    : [];

  const mutualSummaryText = (() => {
    if (mutualCount <= 0 || mutualPreview.length === 0) return null;
    const first = mutualPreview[0]?.full_name || "1 connection";
    if (mutualCount === 1) {
      return `${first} is a mutual connection`;
    }
    if (mutualCount === 2 && mutualPreview[1]?.full_name) {
      return `${first} and ${mutualPreview[1].full_name} are mutual connections`;
    }
    const others = mutualCount - 1;
    return `${first} and ${others} ${others === 1 ? "other" : "others"} mutual ${others === 1 ? "connection" : "connections"}`;
  })();

  return (
    <section>
      {/* Cover Banner */}
      <div className="relative h-36 sm:h-44 md:h-48 w-full rounded-md bg-linear-to-r from-cyan-100 to-blue-200">
        <button
          type="button"
          onClick={() => setPhotoViewerMode("cover")}
          aria-label="View cover photo"
          className="group relative block w-full h-full rounded-md overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor"
        >
          <Image
            src={coverImage || defaultCoverImage}
            unoptimized={Boolean(coverImage)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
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
        <input
          type="file"
          ref={coverImgRef}
          accept=".jpg,.jpeg,.png,.webp,image/*"
          className="hidden"
          onChange={handleCoverImageChange}
        />
        {profileData?.is_own_profile && (
          <button
            type="button"
            aria-label="Edit cover photo"
            onClick={(e) => {
              e.stopPropagation();
              openCropperForField("cover_image");
            }}
            className="absolute top-3 right-3 z-10 cursor-pointer p-1.5 rounded-full bg-primaryColor shadow-sm hover:opacity-90 transition-opacity"
          >
            <EditeSquareIcon className="text-whiteColor" />
          </button>
        )}
      </div>

      {/* Overlapping Avatar + Top Edit Action */}
      <div className="px-3 sm:px-4 flex items-start justify-between">
        <div className="-mt-10 sm:-mt-12 relative z-10 h-20 w-20 sm:h-24 sm:w-24 rounded-full border-2 sm:border-[3px] border-white bg-bgLightColor shadow-sm flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={() => setPhotoViewerMode("profile")}
            aria-label="View profile photo"
            className="group relative w-full h-full rounded-full overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor"
          >
            <Image
              src={profileImage || logoPreview}
              unoptimized={Boolean(profileImage)}
              className="w-full h-full object-cover transition-all duration-200 group-hover:brightness-90"
              alt={`${displayName} profile photo`}
              width={96}
              height={96}
            />
          </button>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/*"
            ref={profileImgRef}
            className="hidden"
            onChange={handleProfileImageChange}
          />
          {profileData?.is_own_profile && (
            <button
              type="button"
              aria-label="Edit profile photo"
              onClick={(e) => {
                e.stopPropagation();
                openCropperForField("profile_image");
              }}
              className="absolute bottom-0 right-0 z-10 bg-primaryColor p-1 rounded-full cursor-pointer shadow-sm hover:opacity-90 transition-opacity"
            >
              <EditeSquareIcon className="text-whiteColor" />
            </button>
          )}
        </div>

        {profileData?.is_own_profile && (
          <div className="flex gap-6 pt-2">
            <button
              type="button"
              aria-label="Edit profile details"
              onClick={() => setIsNotify(true)}
              className="cursor-pointer"
            >
              <PencileIcon />
            </button>
          </div>
        )}
      </div>

      {/* Main Identity + Current Org Body */}
      <div className="mt-3 border-b border-borderColor pb-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          <div className="md:col-span-2 min-w-0">
            <h4 className="text-lg font-semibold text-headerColor leading-[150%] wrap-break-word">
              {displayName}{" "}
              <VerifiedBadge
                show={profileData?.has_verified_badge}
                className="h-4.5 w-4.5"
              />
            </h4>
            {(profileData?.title || professions.length > 0) && (
              <p className="text-grayColor1 text-sm wrap-break-word">
                {profileData?.title || professions.join(", ")}
              </p>
            )}

            {locationText && (
              <p className="text-grayColor1 text-sm">{locationText}</p>
            )}

            <div className="my-2 text-grayColor1">
              {profileData?.is_own_profile ? (
                <Link
                  href="/mu/my-network/my-connection"
                  className="text-sm hover:underline"
                >
                  {profileData?.total_connections || 0}{" "}
                  {(profileData?.total_connections || 0) === 1
                    ? "Connection"
                    : "Connections"}
                </Link>
              ) : (
                <p className="text-sm">
                  {profileData?.total_connections || 0}{" "}
                  {(profileData?.total_connections || 0) === 1
                    ? "Connection"
                    : "Connections"}
                </p>
              )}
            </div>

            {!profileData?.is_own_profile && mutualSummaryText && (
              <div className="mt-2 flex items-center gap-2 text-xs sm:text-sm text-descriptionColor">
                <div className="flex -space-x-2 shrink-0">
                  {mutualPreview.map((mutual, index) => (
                    <Image
                      key={mutual.id ?? index}
                      src={mutual.profile_image_url || logoPreview}
                      unoptimized={Boolean(mutual.profile_image_url)}
                      alt={mutual.full_name || "Mutual connection"}
                      width={24}
                      height={24}
                      className="h-6 w-6 rounded-full border-2 border-white object-cover bg-bgLightColor"
                    />
                  ))}
                </div>
                <span className="min-w-0 truncate">{mutualSummaryText}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center text-descriptionColor font-semibold gap-2">
              <MdWorkOutline size={22} className="shrink-0" />
              {!profileData?.is_own_profile &&
              !profileData?.current_position ? (
                <div>---</div>
              ) : profileData?.current_position ? (
                <p>
                  {profileData?.current_position?.company_name ||
                    profileData?.current_position?.name ||
                    ""}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (existingExperiences.length > 0) {
                      const firstExp = existingExperiences[0];
                      setSelectedCompanyId(
                        firstExp?.company_id || firstExp?.company?.id || null,
                      );
                      setOpenSelectExperienceModal(true);
                    } else {
                      setOpenExperienceForm(true);
                    }
                  }}
                  className={`${BUTTON_STYLES.borderBtn} flex items-center gap-1 py-1.5! text-sm! px-2.5!`}
                >
                  <Plus className="h-4 w-4" />
                  Add Experience
                </button>
              )}
            </div>

            <div className="flex items-center text-descriptionColor font-semibold gap-1.5">
              <PiStudent size={24} className="shrink-0" />
              {!profileData?.is_own_profile &&
              !profileData?.current_institute ? (
                <div>---</div>
              ) : profileData?.current_institute ? (
                <p>{profileData?.current_institute?.name}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (existingStudies.length > 0) {
                      const firstEdu = existingStudies[0];
                      setSelectedInstituteId(
                        firstEdu?.institution_id ||
                          firstEdu?.institution?.id ||
                          null,
                      );
                      setOpenSelectInstituteModal(true);
                    } else {
                      setOpenEducationForm(true);
                    }
                  }}
                  className={`${BUTTON_STYLES.borderBtn} flex items-center gap-1 py-1.5! text-sm! px-2.5!`}
                >
                  <Plus className="h-4 w-4" />
                  Add Institute
                </button>
              )}
            </div>
          </div>
        </div>

        {!profileData?.is_own_profile && (
          <div className="mt-4">
            <ProfileConnectionAction
              profileData={profileData}
              userId={userId}
            />
          </div>
        )}
      </div>

      {photoViewerMode !== null && (
        <ProfilePhotoViewerDialog
          open={photoViewerMode !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setPhotoViewerMode(null);
          }}
          mode={photoViewerMode}
          onModeChange={setPhotoViewerMode}
          userName={displayName}
          profileSrc={profileImage || logoPreview}
          coverSrc={coverImage || defaultCoverImage}
          hasCustomProfile={Boolean(profileImage)}
          hasCustomCover={Boolean(coverImage)}
        />
      )}

      {openSelectInstituteModal && (
        <RootDialog
          open={openSelectInstituteModal}
          setOpen={setOpenSelectInstituteModal}
          ariaLabel="Select Current Institute"
          className="sm:max-w-lg max-w-[92vw]"
        >
          <div className="p-6 space-y-5">
            <div className="space-y-1 pr-6">
              <h3 className="text-xl font-semibold text-headerColor">
                Select Current Institute
              </h3>
              <p className="text-sm text-grayColor1">
                Choose an institute from your saved education, or add a new one.
              </p>
            </div>
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {existingStudies.map((edu: any) => {
                const instId = edu?.institution_id || edu?.institution?.id;
                const instName =
                  edu?.institution?.name || edu?.institution_name || "Institute";
                const isSelected = selectedInstituteId === instId;
                return (
                  <label
                    key={edu.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-primaryColor bg-primaryColor/5"
                        : "border-borderColor hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="currentInstituteOption"
                      checked={isSelected}
                      onChange={() => setSelectedInstituteId(instId)}
                      className="mt-1 h-4 w-4 accent-primaryColor"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-headerColor truncate">
                        {instName}
                      </p>
                      <p className="text-xs text-grayColor1 truncate mt-0.5">
                        {[edu.degree, edu.field_study].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-borderColor">
              <button
                type="button"
                onClick={() => {
                  setOpenSelectInstituteModal(false);
                  setOpenEducationForm(true);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primaryColor hover:underline cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add New Education
              </button>
              <button
                type="button"
                disabled={!selectedInstituteId || isUpdatingCurrent}
                onClick={async () => {
                  if (!selectedInstituteId) return;
                  try {
                    await profileAboutUpdate({
                      current_institute_id: selectedInstituteId,
                    }).unwrap();
                    toast.success("Current institute updated!");
                    setOpenSelectInstituteModal(false);
                  } catch (err: any) {
                    toast.error(
                      err?.data?.message || "Failed to update current institute.",
                    );
                  }
                }}
                className="rounded-full bg-primaryColor px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer transition-opacity"
              >
                {isUpdatingCurrent ? "Saving..." : "Set as Current"}
              </button>
            </div>
          </div>
        </RootDialog>
      )}

      {openSelectExperienceModal && (
        <RootDialog
          open={openSelectExperienceModal}
          setOpen={setOpenSelectExperienceModal}
          ariaLabel="Select Current Experience"
          className="sm:max-w-lg max-w-[92vw]"
        >
          <div className="p-6 space-y-5">
            <div className="space-y-1 pr-6">
              <h3 className="text-xl font-semibold text-headerColor">
                Select Current Experience
              </h3>
              <p className="text-sm text-grayColor1">
                Choose an organization from your saved experience, or add a new one.
              </p>
            </div>
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {existingExperiences.map((exp: any) => {
                const compId = exp?.company_id || exp?.company?.id;
                const compName =
                  exp?.company?.name || exp?.company_name || "Organization";
                const isSelected = selectedCompanyId === compId;
                return (
                  <label
                    key={exp.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-primaryColor bg-primaryColor/5"
                        : "border-borderColor hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="currentExperienceOption"
                      checked={isSelected}
                      onChange={() => setSelectedCompanyId(compId)}
                      className="mt-1 h-4 w-4 accent-primaryColor"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-headerColor truncate">
                        {compName}
                      </p>
                      <p className="text-xs text-grayColor1 truncate mt-0.5">
                        {exp.title || "Role"}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-borderColor">
              <button
                type="button"
                onClick={() => {
                  setOpenSelectExperienceModal(false);
                  setOpenExperienceForm(true);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primaryColor hover:underline cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add New Experience
              </button>
              <button
                type="button"
                disabled={!selectedCompanyId || isUpdatingCurrent}
                onClick={async () => {
                  if (!selectedCompanyId) return;
                  try {
                    await profileAboutUpdate({
                      current_position_id: selectedCompanyId,
                    }).unwrap();
                    toast.success("Current experience updated!");
                    setOpenSelectExperienceModal(false);
                  } catch (err: any) {
                    toast.error(
                      err?.data?.message || "Failed to update current experience.",
                    );
                  }
                }}
                className="rounded-full bg-primaryColor px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer transition-opacity"
              >
                {isUpdatingCurrent ? "Saving..." : "Set as Current"}
              </button>
            </div>
          </div>
        </RootDialog>
      )}

      {openEducationForm && (
        <ProfileEducationForm
          open={openEducationForm}
          setOpen={setOpenEducationForm}
        />
      )}
      {openExperienceForm && (
        <ExpreanceAddFrom
          open={openExperienceForm}
          setOpen={setOpenExperienceForm}
        />
      )}
      {isNotify && (
        <ProfileUpdateForm
          profileData={profileData}
          open={isNotify}
          setOpen={setIsNotify}
        />
      )}
      <ImageManipulatorDialog
        open={cropTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setCropTarget(null);
        }}
        imageSrc={cropImageSrc}
        mode={cropTarget === "cover_image" ? "cover" : "logo"}
        title={
          cropTarget === "cover_image"
            ? "Edit Cover Photo"
            : "Edit Profile Photo"
        }
        apertureShape="circle"
        fileName={cropFileName}
        onReplaceFile={(file) => {
          if (cropTarget) openCropperWithFile(file, cropTarget);
        }}
        onApply={async ({ file, previewUrl }) => {
          if (!cropTarget) return;
          await handleApplyCroppedMedia(file, previewUrl, cropTarget);
        }}
      />
      </section>
  );
}

export default ProfileHeroSection;

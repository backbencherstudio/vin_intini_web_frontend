"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { Skeleton } from "@/components/ui/skeleton";
import { useFollowIndustryMutation } from "@/feature/slice/jobs/industrySlice";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
} from "@/feature/slice/user/userSlice";
import {
  PROFILE_ROLE_CARDS,
  type ProfileRoleIconKey,
} from "@/lib/onboardingConstants";
import {
  ClinicalIcon,
  IndustryIcon,
  PencileIcon,
  ProfessionalIcon,
  ResearcherIcon,
  StudentIcon,
} from "@/public/svgIcons/Icons";
import {
  Building2,
  Check,
  Plus,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ComponentType } from "react";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  ProfileInterestsDialog,
  ProfileRolesDialog,
} from "./ProfileDialogs";

const ROLE_ICON_MAP: Record<
  ProfileRoleIconKey,
  ComponentType<{ className?: string }>
> = {
  student: StudentIcon,
  professional: ProfessionalIcon,
  researcher: ResearcherIcon,
  clinical: ClinicalIcon,
  industry: IndustryIcon,
};

type InterestTab = "interests" | "roles" | "industries";

type FollowedIndustryItem = {
  id: number;
  name?: string;
  logo?: string | null;
  category?: string | null;
  followers_count?: number;
  is_following?: boolean;
};

function ProfileFocusAreasCard({ userId }: { userId?: string }) {
  const profileQuery = useGetProfileByIdQuery(userId ?? "", {
    skip: !userId,
  });
  const myProfileQuery = useGetMyProfileQuery("profile", {
    skip: Boolean(userId),
  });
  const { data, isLoading } = userId ? profileQuery : myProfileQuery;

  const [activeTab, setActiveTab] = useState<InterestTab>("interests");
  const [openRoles, setOpenRoles] = useState(false);
  const [openInterests, setOpenInterests] = useState(false);
  const [pendingIndustryId, setPendingIndustryId] = useState<number | null>(
    null,
  );
  const [followIndustry] = useFollowIndustryMutation();

  if (isLoading) {
    return (
      <section className="pb-4 mt-6">
        <Skeleton className="h-5 w-40 bg-gray-200 mb-3" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-7 w-28 rounded-full bg-gray-200" />
          <Skeleton className="h-7 w-32 rounded-full bg-gray-200" />
        </div>
      </section>
    );
  }

  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile && !userId);
  const roles: string[] = Array.isArray(profileData?.profession)
    ? profileData.profession.filter(Boolean)
    : [];
  const interests: string[] = Array.isArray(profileData?.interests)
    ? profileData.interests.filter(Boolean)
    : [];
  const followedIndustries: FollowedIndustryItem[] = Array.isArray(
    profileData?.followed_industries,
  )
    ? profileData.followed_industries
    : [];
  const suggestedIndustries: FollowedIndustryItem[] =
    isOwnProfile && Array.isArray(profileData?.suggested_industries)
      ? profileData.suggested_industries
      : [];

  const renderIndustryCard = (industry: FollowedIndustryItem) => {
    const isFollowing = Boolean(industry.is_following);
    const isUpdating = pendingIndustryId === industry.id;

    return (
      <div
        key={industry.id}
        className="flex items-center justify-between gap-3 rounded-lg border border-borderColor bg-white p-3.5 transition-colors hover:border-primaryColor/40 hover:bg-[#FCFCFD]"
      >
        <Link
          href={`/mu/industry/${industry.id}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-borderColor/60 bg-bgLightColor">
            {industry.logo ? (
              <Image
                src={industry.logo}
                unoptimized
                alt={industry.name || "Industry"}
                width={44}
                height={44}
                className="h-full w-full object-cover"
              />
            ) : (
              <Building2 className="h-5 w-5 text-primaryColor" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-headerColor sm:text-base">
              {industry.name || "Industry"}
            </p>
            <p className="truncate text-xs text-descriptionColor">
              {[
                industry.category,
                `${industry.followers_count ?? 0} ${(industry.followers_count ?? 0) === 1 ? "follower" : "followers"}`,
              ]
                .filter(Boolean)
                .join(" • ")}
            </p>
          </div>
        </Link>

        <button
          type="button"
          disabled={isUpdating}
          onClick={async () => {
            setPendingIndustryId(industry.id);
            try {
              await followIndustry({ id: industry.id }).unwrap();
            } catch (err: unknown) {
              const code = (err as { data?: { code?: string } })?.data?.code;
              if (code !== "PROFILE_SETUP_INCOMPLETE") {
                toast.error("Failed to update follow status.");
              }
            } finally {
              setPendingIndustryId(null);
            }
          }}
          className={`${BUTTON_STYLES.borderBtn} inline-flex shrink-0 items-center gap-1 px-3! py-1.5! text-xs!`}
        >
          {isUpdating ? (
            "..."
          ) : isFollowing ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Following</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              <span>Follow</span>
            </>
          )}
        </button>
      </div>
    );
  };

  if (
    !isOwnProfile &&
    roles.length === 0 &&
    interests.length === 0 &&
    followedIndustries.length === 0
  ) {
    return null;
  }

  const tabs: Array<{ id: InterestTab; label: string }> = [
    { id: "interests", label: "Brain Health Interests" },
    { id: "roles", label: "Roles & Background" },
    { id: "industries", label: "Industries" },
  ];

  return (
    <section className="pb-6 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-headerColor sm:text-xl">
          Interests
        </h2>
        <div className="flex items-center gap-2">
          {isOwnProfile && activeTab !== "industries" && (
            <button
              type="button"
              aria-label={
                activeTab === "interests"
                  ? "Edit brain health interests"
                  : "Edit roles"
              }
              onClick={() =>
                activeTab === "interests"
                  ? setOpenInterests(true)
                  : setOpenRoles(true)
              }
              className="cursor-pointer rounded-full p-1.5 text-headerColor hover:bg-bgLightColor hover:text-primaryColor transition-colors"
            >
              <PencileIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Underline tabs */}
      <div className="mt-3 flex flex-wrap gap-6 border-b border-borderColor">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "border-primaryColor text-primaryColor"
                  : "border-transparent text-descriptionColor hover:text-headerColor"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="pt-4">
        {activeTab === "interests" && (
          <div>
            {interests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full bg-bgLightColor px-4 py-1.5 text-sm font-medium text-headerColor"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            ) : isOwnProfile ? (
              <div>
                <p className="text-sm text-descriptionColor mb-3">
                  Select Psychology, Neuroscience, or Research topics you follow.
                </p>
                <button
                  type="button"
                  onClick={() => setOpenInterests(true)}
                  className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-1.5 text-xs! px-3! py-1.5!`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Select Brain Health Interests
                </button>
              </div>
            ) : (
              <p className="text-sm text-descriptionColor">
                No interests added yet.
              </p>
            )}
          </div>
        )}

        {activeTab === "roles" && (
          <div>
            {roles.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roles.map((role) => {
                  const card = PROFILE_ROLE_CARDS.find(
                    (item) => item.title.toLowerCase() === role.toLowerCase(),
                  );
                  const Icon = card
                    ? ROLE_ICON_MAP[card.icon]
                    : ProfessionalIcon;
                  return (
                    <div
                      key={role}
                      className="flex items-start gap-3 rounded-lg border border-borderColor bg-white p-3.5"
                    >
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primaryColor/10">
                        <Icon className="h-5 w-5 text-primaryColor" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-[140%] text-headerColor sm:text-base">
                          {card?.title || role}
                        </p>
                        {card?.subtitle && (
                          <p className="mt-1 text-xs leading-5 text-descriptionColor">
                            {card.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : isOwnProfile ? (
              <div>
                <p className="text-sm text-descriptionColor mb-3">
                  Add your clinical, academic, or research background roles.
                </p>
                <button
                  type="button"
                  onClick={() => setOpenRoles(true)}
                  className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-1.5 text-xs! px-3! py-1.5!`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Select your roles
                </button>
              </div>
            ) : (
              <p className="text-sm text-descriptionColor">
                No roles added yet.
              </p>
            )}
          </div>
        )}

        {activeTab === "industries" && (
          <div className="space-y-5">
            {followedIndustries.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {followedIndustries.map((industry) => renderIndustryCard(industry))}
              </div>
            ) : (
              <p className="text-sm text-descriptionColor">
                {isOwnProfile && suggestedIndustries.length > 0
                  ? "No industries followed yet. Follow suggested industries below:"
                  : "No industries followed yet."}
              </p>
            )}

            {isOwnProfile && suggestedIndustries.length > 0 && (
              <div className="space-y-3 border-t border-borderColor/70 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-descriptionColor">
                  Suggested Industries to Follow
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {suggestedIndustries.map((industry) =>
                    renderIndustryCard(industry),
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {openRoles && (
        <ProfileRolesDialog
          open={openRoles}
          setOpen={setOpenRoles}
          initialRoles={roles}
        />
      )}

      {openInterests && (
        <ProfileInterestsDialog
          open={openInterests}
          setOpen={setOpenInterests}
          initialInterests={interests}
        />
      )}
    </section>
  );
}

export default ProfileFocusAreasCard;

"use client";

import { BUTTON_STYLES } from "@/components/reusable/buttonStyles";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetMyProfileQuery,
  useGetProfileByIdQuery,
} from "@/feature/slice/user/userSlice";
import { PencileIcon } from "@/public/svgIcons/Icons";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ProfileSkillsDialog } from "./ProfileDialogs";

type SkillItem = {
  id?: number;
  name?: string;
};

function ProfileSkillsCard({ userId }: { userId?: string }) {
  const profileQuery = useGetProfileByIdQuery(userId ?? "", {
    skip: !userId,
  });
  const myProfileQuery = useGetMyProfileQuery("profile", {
    skip: Boolean(userId),
  });
  const { data, isLoading } = userId ? profileQuery : myProfileQuery;
  const [openEdit, setOpenEdit] = useState(false);

  if (isLoading) {
    return (
      <section className="pb-4 mt-6 border-b border-borderColor">
        <Skeleton className="h-5 w-32 bg-gray-200 mb-3" />
        <div className="space-y-3">
          <Skeleton className="h-5 w-44 bg-gray-200" />
          <Skeleton className="h-5 w-52 bg-gray-200" />
        </div>
      </section>
    );
  }

  const profileData = data?.data;
  const isOwnProfile = Boolean(profileData?.is_own_profile && !userId);
  const skills: SkillItem[] = Array.isArray(profileData?.skills)
    ? profileData.skills
    : [];

  if (!isOwnProfile && skills.length === 0) {
    return null;
  }

  return (
    <section className="pb-4 mt-6 border-b border-borderColor">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h2 className="text-lg font-semibold text-headerColor sm:text-xl">
          Skills
        </h2>
        {isOwnProfile && (
          <button
            type="button"
            aria-label="Edit skills"
            onClick={() => setOpenEdit(true)}
            className="cursor-pointer rounded-full p-1.5 text-headerColor hover:bg-bgLightColor hover:text-primaryColor transition-colors"
          >
            <PencileIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {skills.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2 pb-1">
          {skills.map((skill, idx) => {
            const label =
              typeof skill === "string" ? skill : skill?.name || "";
            if (!label) return null;
            return (
              <span
                key={skill?.id ?? `${label}-${idx}`}
                className="rounded-full bg-bgLightColor px-4 py-1.5 text-sm font-medium text-headerColor"
              >
                {label}
              </span>
            );
          })}
        </div>
      ) : (
        <div className="pt-1">
          <p className="text-sm text-descriptionColor mb-3">
            Showcase up to 5 top skills on your profile.
          </p>
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setOpenEdit(true)}
              className={`${BUTTON_STYLES.borderBtn} inline-flex items-center gap-1.5 text-xs! px-3! py-1.5!`}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Skills
            </button>
          )}
        </div>
      )}

      {openEdit && (
        <ProfileSkillsDialog
          open={openEdit}
          setOpen={setOpenEdit}
          initialSkills={skills
            .map((s) => (typeof s === "string" ? s : s?.name || ""))
            .filter(Boolean)}
        />
      )}
    </section>
  );
}

export default ProfileSkillsCard;

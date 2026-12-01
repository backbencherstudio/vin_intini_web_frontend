import { EducationType } from "@/lib/type";
import { DeleteIcon, PencileIcon } from "@/public/svgIcons/Icons";
import { useState } from "react";
import { PiStudent } from "react-icons/pi";
import EducationDelete from "./EducationDelete";
import ProfileEducationForm from "./ProfileEducationForm";

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function parseMonthIndex(month?: string | null): number {
  if (!month) return 0;
  const key = month.trim().slice(0, 3).toLowerCase();
  return key in MONTH_INDEX ? MONTH_INDEX[key] : 0;
}

function formatMonthYear(
  month?: string | null,
  year?: string | number | null,
): string {
  const shortMonth = month ? month.trim().slice(0, 3) : "";
  const yearStr = year ? String(year).trim() : "";
  return [shortMonth, yearStr].filter(Boolean).join(" ");
}

function formatEducationDuration(item: EducationType): string | null {
  const startYear = Number(item.start_year);
  if (!startYear) return null;

  const startTotalMonths = startYear * 12 + parseMonthIndex(item.start_month);
  let endTotalMonths: number;

  if (item.is_current) {
    const now = new Date();
    endTotalMonths = now.getFullYear() * 12 + now.getMonth();
  } else {
    const endYear = Number(item.end_year);
    if (!endYear) return null;
    endTotalMonths = endYear * 12 + parseMonthIndex(item.end_month);
  }

  const totalMonths = endTotalMonths - startTotalMonths;
  if (totalMonths < 0) return null;

  const years = Math.floor(totalMonths / 12);
  const remainingMonths = totalMonths % 12;
  const parts: string[] = [];

  if (years > 0) {
    parts.push(`${years} year${years === 1 ? "" : "s"}`);
  }
  if (remainingMonths > 0) {
    parts.push(`${remainingMonths} month${remainingMonths === 1 ? "" : "s"}`);
  }

  return parts.length > 0 ? parts.join(" ") : "Less than a month";
}

function ProfileEducationCard({
  item,
  is_own_experience,
}: {
  item: EducationType;
  is_own_experience?: boolean;
}) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const handleEdite = (item: EducationType) => {
    setIsEditOpen(true);
  };

  return (
    <article className="py-4 border-b border-borderColor last:border-b-0">
      <div className="flex items-start gap-2.5">
        <div className="h-11 w-11 shrink-0 flex items-center justify-center bg-primaryColor rounded-md">
          <PiStudent className="text-whiteColor w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold leading-[1.2] text-descriptionColor">
              {item.institution?.name || "Institution Name"}
            </h3>
            {is_own_experience && (
              <button
                type="button"
                onClick={() => handleEdite(item)}
                className="cursor-pointer"
              >
                <PencileIcon className="h-4 w-4 text-descriptionColor" />
              </button>
            )}
            {is_own_experience && (
              <button
                onClick={() => setIsDeleteOpen(true)}
                type="button"
                className="cursor-pointer"
              >
                <DeleteIcon className="h-4 w-4 text-redColor" />
              </button>
            )}
          </div>

          <p className="mt-1 text-sm text-descriptionColor">
            {[
              item.degree,
              item.field_study
                ? item.field_study.replace(/^Generic degree in\s+/i, "")
                : null,
            ]
              .filter(Boolean)
              .join(" • ")}
          </p>
          <p className="mt-1 text-sm text-descriptionColor">
            {[
              formatMonthYear(item.start_month, item.start_year),
              item?.is_current
                ? item?.status || "Present"
                : formatMonthYear(item.end_month, item.end_year),
              formatEducationDuration(item),
            ]
              .filter(Boolean)
              .join(" • ")}
          </p>
          {item.grade && (
            <p className="mt-0.5 text-sm text-descriptionColor">
              GPA: {item.grade}
            </p>
          )}
        </div>
      </div>

      {item.description && (
        <div className="mt-4 pl-13">
          <h5 className="text-sm font-semibold text-descriptionColor">
            Description
          </h5>
          <p className="mt-1.5 text-base leading-[1.45] text-descriptionColor">
            {item.description}
          </p>
        </div>
      )}

      {item.activities && (
        <div className="mt-4 pl-13">
          <h5 className="text-sm font-semibold text-descriptionColor">
            Activities and societies
          </h5>
          <p className="mt-1.5 text-base leading-[1.45] text-descriptionColor">
            {item.activities}
          </p>
        </div>
      )}

      {item.skills_data.length > 0 && (
        <div className="mt-4 pl-13">
          <h5 className="text-sm font-semibold text-descriptionColor">
            Skills
          </h5>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.skills_data.map((skill, skillIndex) => (
              <span
                key={`${item.id}-${skill?.id ?? skill?.name ?? skillIndex}`}
                className="rounded-full bg-bgLightColor px-4 py-1.5 text-base font-medium text-headerColor"
              >
                {skill?.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {isEditOpen && (
        <ProfileEducationForm
          open={isEditOpen}
          setOpen={setIsEditOpen}
          initialValues={item}
        />
      )}
      {isDeleteOpen && (
        <EducationDelete
          educationId={item.id}
          setIsOpen={setIsDeleteOpen}
          open={isDeleteOpen}
        />
      )}
    </article>
  );
}

export default ProfileEducationCard;

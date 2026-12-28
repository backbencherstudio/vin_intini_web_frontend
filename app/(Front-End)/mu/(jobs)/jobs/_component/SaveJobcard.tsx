"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import { useSaveUserJobMutation } from "@/feature/slice/jobs/userJobSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { formatNumberIntoK, getApplicationStatusConfig } from "@/lib/utils";
import {
  getEmptySalaryFallbackLabel,
  isNonMonetarySalaryType,
} from "@/public/demoData/RealData";
import { sanitizeJobHtml } from "@/lib/jobSecurityHelpers";
import {
  ApplicantIcon,
  OpenEyeIcon,
  SaveJobBaseIcon,
} from "@/public/svgIcons/Icons";
import { Bookmark, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { FiBookmark } from "react-icons/fi";
import { IoMdDoneAll } from "react-icons/io";
import ApplyTypeModal from "./ApplyTypeModal";
import { JOB_APPLY_UPGRADE_HREF, jobApplyAccess } from "@/helper/jobApplyAccess";
import { formatBadge } from "@/lib/jobStatusHelper";

export interface SaveJobcardProps {
  job: any;
  onUnsave?: (jobId: string | number) => void;
  showSaveButton?: boolean;
  status?: string;
  isApply?: boolean;
  onViewApplication?: () => void;
}

function SaveJobcard({
  job,
  onUnsave,
  showSaveButton = true,
  status,
  isApply = false,
  onViewApplication,
}: SaveJobcardProps) {
  const [saveUserJob, { isLoading: isUnsaving }] = useSaveUserJobMutation();
  const { data: userProfile } = useGetUserProfileQuery("user");
  const jobData = job?.job ?? job;
  const [isOpen, setIsOpen] = useState(false);
  const company = jobData?.company || jobData?.industry;
  const companyName = company?.name || "Company";
  const jobTitle = jobData?.job_title || jobData?.title || "UI/UX Designer";
  const jobId = jobData?.id || job?.id;

  const currentUserId = userProfile?.user?.id;
  const currentIndustryId = userProfile?.industry?.company?.id;
  const jobIndustryId = company?.id ?? jobData?.industry_id;
  const isOwnJob = Boolean(
    jobData?.is_own_industry ||
      job?.is_own_industry ||
      (currentIndustryId &&
        jobIndustryId &&
        Number(currentIndustryId) === Number(jobIndustryId)) ||
      (currentUserId &&
        jobData?.created_by &&
        Number(currentUserId) === Number(jobData.created_by)),
  );
  // Premium and Industry Pro members apply (Industry Pro also to their own company's jobs);
  // anyone else is sent to the Premium plan.
  const access = jobApplyAccess(userProfile);
  const isOpenForApplications = !jobData?.status || jobData.status === "published";
  const canApply = isApply;

  const workMode = jobData?.work_mode || "Remote";
  const employmentType = jobData?.employment_type || "Full-time";
  const networkType =
    jobData?.network_type || jobData?.category || jobData?.position || "Design";

  const location =
    jobData?.location ||
    [jobData?.city?.name, jobData?.state?.name].filter(Boolean).join(", ") ||
    "California, United States";

  const isNonMonetary =
    isNonMonetarySalaryType(jobData?.salary_type) ||
    (!jobData?.salary_min && !jobData?.salary_max);

  const salaryFallbackLabel = getEmptySalaryFallbackLabel(jobData?.salary_type);

  const salaryDisplay = isNonMonetary
    ? salaryFallbackLabel
    : jobData?.salary_min && jobData?.salary_max
      ? `$${formatNumberIntoK({ value: jobData.salary_min })} - $${formatNumberIntoK({ value: jobData.salary_max })}`
      : jobData?.salary_min
        ? `$${formatNumberIntoK({ value: jobData.salary_min })}`
        : salaryFallbackLabel;

  const statusConfig = getApplicationStatusConfig(status);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!jobId || isUnsaving) return;

    try {
      const response = await saveUserJob(jobId).unwrap();
      toast.success(response?.message || "Job removed from saved jobs!");
      onUnsave?.(jobId);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update saved job");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-borderColor/80 p-4  hover:shadow-md transition-shadow duration-200 flex flex-col justify-between">
      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Logo */}
            <div className="w-12 h-12 rounded-full bg-bgColor border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
              {company?.logo ? (
                <Image
                  src={company.logo}
                  alt={companyName}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-600 font-bold text-lg">
                  {<SaveJobBaseIcon />}
                </div>
              )}
            </div>

            {/* Title & Company */}
            <div className="min-w-0">
              <Link
                href={`/mu/jobs-details/${jobId}`}
                className="text-base sm:text-lg font-bold text-headerColor hover:text-primaryColor transition-colors truncate block leading-snug"
              >
                {jobTitle}
              </Link>
              <p className="text-sm text-grayColor1 truncate mt-0.5">
                {companyName}
              </p>
            </div>
          </div>

          {/* Bookmark Button */}
          {showSaveButton && (
            <button
              type="button"
              onClick={handleToggleSave}
              disabled={isUnsaving}
              className="flex flex-col items-center justify-center text-primaryColor hover:opacity-80 transition cursor-pointer shrink-0 disabled:opacity-50"
              title="Saved job"
            >
              {job?.is_saved ? (
                <Bookmark className="w-6 h-6 fill-primaryColor ml-0.75 text-primaryColor" />
              ) : (
                <FiBookmark className="w-6 h-6 ml-0.75" />
              )}
              <span className="text-[11px] text-grayColor1 font-medium mt-0.5">
                Saved
              </span>
            </button>
          )}
        </div>

        {/* Badges Row */}
        <div className="flex flex-wrap items-center gap-2 mt-3.5">
          {employmentType && (
            <span className="bg-bgColor text-grayColor1 text-xs font-medium px-2.5 py-1 rounded-full capitalize">
              {formatBadge(employmentType)}
            </span>
          )}
          {workMode && (
            <span className="bg-bgColor text-grayColor1 text-xs font-medium px-2.5 py-1 rounded-full capitalize">
              {formatBadge(workMode)}
            </span>
          )}
          {networkType && (
            <span className="bg-bgColor text-grayColor1 text-xs font-medium px-2.5 py-1 rounded-full capitalize">
              {formatBadge(networkType)}
            </span>
          )}
        </div>

        {/* Description */}
        <p
          dangerouslySetInnerHTML={{ __html: sanitizeJobHtml(jobData?.job_description) }}
          className="text-sm text-grayColor1 leading-relaxed line-clamp-2 mt-3.5"
        ></p>
      </div>

      {/* Bottom Row: Status Banner or Location/Salary */}
      {status !== undefined ? (
        <div className="mt-4 pt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={onViewApplication}
            className={`w-full py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold transition-all select-none border flex items-center justify-center gap-2 ${statusConfig.className} ${onViewApplication ? "cursor-pointer hover:shadow-xs active:scale-[0.99]" : ""}`}
            title={onViewApplication ? "Click to view application details" : undefined}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusConfig.dotClassName}`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${statusConfig.dotClassName}`}
              ></span>
            </span>
            <span>{statusConfig.label}</span>
          </button>
          {onViewApplication && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onViewApplication();
              }}
              className="w-full py-2 px-3 rounded-xl border border-primaryColor/40 bg-primaryColor/5 hover:bg-primaryColor hover:text-white text-primaryColor text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <OpenEyeIcon />
              <span>View Application Details</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 mt-4 pt-2 border-t border-gray-50 text-sm">
          <div
            title={location}
            className="flex items-center gap-1.5 text-xs sm:text-sm text-grayColor1 min-w-0 truncate"
          >
            <MapPin className="w-4 h-4 text-grayColor1 shrink-0" />
            <span className="truncate">{location}</span>
          </div>
          <div className="shrink-0 text-right">
            <span className="text-sm sm:text-base font-bold text-headerColor">
              {salaryDisplay}
            </span>
            {!isNonMonetary && jobData?.salary_type && (
              <span className="text-xs sm:text-sm text-grayColor1 font-normal">
                /{jobData?.salary_type}
              </span>
            )}
          </div>
        </div>
      )}
      {canApply && (
        <div className=" flex items-center gap-2 mt-4">
          {jobData?.is_applied ? (
            <ButtonReuseable
              title="Applied"
              disabled
              icon={<IoMdDoneAll className="w-4 h-4 text-lightGreenColor2" />}
              className="px-5 font-semibold! py-2! rounded-full! disabled:bg-lightGreenColor2/10! disabled:text-lightGreenColor2! disabled:border-lightGreenColor2! cursor-not-allowed! text-sm!"
            />
          ) : !isOpenForApplications ? null : access === "apply" ? (
            <ButtonReuseable
              title="Apply Now"
              onClick={() => setIsOpen(true)}
              icon={<ApplicantIcon className="w-4 h-4" />}
              className="w-full bg-primaryColor py-2!"
            />
          ) : (
            <Link
              href={JOB_APPLY_UPGRADE_HREF}
              className="w-full bg-primaryColor py-2! text-white rounded-lg flex items-center justify-center gap-2 font-medium"
            >
              <ApplicantIcon className="w-4 h-4" />
              Apply Now
            </Link>
          )}

          <Link
            href={`/mu/jobs-details/${jobId}`}
            className="w-full bg-transparent py-2! text-primaryColor border border-primaryColor rounded-lg flex items-center justify-center gap-2 "
          >
            <OpenEyeIcon />
            View
          </Link>
        </div>
      )}

      {canApply && access === "apply" && (
        <ApplyTypeModal
          open={isOpen}
          setOpen={setIsOpen}
          jobData={{
            industry_name: companyName,
            industry_id: jobIndustryId,
            jobTitle,
            jobId,
            job_apply: Boolean(jobData?.is_applied),
            status: jobData?.status,
            is_own_industry: isOwnJob,
          }}
        />
      )}
    </div>
  );
}

export default SaveJobcard;

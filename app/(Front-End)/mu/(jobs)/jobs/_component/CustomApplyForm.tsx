"use client";

import JoditEditor from "@/components/reusable/InputFiled/JoditEditor";
import ReusableInput from "@/components/reusable/InputFiled/ReusableInput";
import { useGetJobDetailsQuery } from "@/feature/slice/jobs/jobSlice";
import { useApplyUserJobMutation } from "@/feature/slice/jobs/userJobSlice";
import {
  useGetMyProfileQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import DetailsSkeleton from "../../../(pro-industry)/_component/jobs/JobsSIngleSkleton";
import ApplicationFilesField from "./ApplicationFilesField";
import CustomJobApplyDetails from "./CustomJobApplyDetails";
import ButtonReuseable from "@/components/reusable/CustomButton";

interface CustomApplyFormProps {
  jobId: string | number;
}

interface CustomApplyFormValues {
  fullName: string;
  email: string;
  phone: string;
  experiences: string;
  currentPosition: string;
  expectedSalary: string;
  location: string;
  linkedinUrl: string;
  portfolioUrl: string;
  coverLetter: string;
  aboutYourself: string;
  skills: string;
  resumes: File[];
}

function CustomApplyForm({ jobId }: CustomApplyFormProps) {
  const router = useRouter();
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  // 1. Fetch Job Details
  const { data: jobData, isLoading: isJobLoading } = useGetJobDetailsQuery(
    jobId,
    { skip: !jobId },
  );

  // 2. Fetch User Profile for Pre-population
  const { data: profileResponse } = useGetMyProfileQuery("profile");
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const [applyUserJob, { isLoading: isSubmittingJob }] =
    useApplyUserJobMutation();

  const user = userProfileData?.user || profileResponse?.data;
  const job = jobData?.data ?? jobData;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CustomApplyFormValues>({
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      experiences: "",
      currentPosition: "",
      expectedSalary: "",
      location: "",
      linkedinUrl: "",
      portfolioUrl: "",
      coverLetter: "",
      aboutYourself: "",
      skills: "",
      resumes: [],
    },
  });

  const resumeFiles = useWatch({ control, name: "resumes" });

  // Pre-fill user data when available
  useEffect(() => {
    if (user) {
      const fullName =
        user.name ||
        [user.first_name, user.last_name].filter(Boolean).join(" ") ||
        "";
      if (fullName) setValue("fullName", fullName);
      if (user.email) setValue("email", user.email);
      if (user.phone) setValue("phone", user.phone);
      if (user.title || user.current_position?.name) {
        setValue(
          "currentPosition",
          user.current_position?.name || user.title || "",
        );
      }
      const userLoc =
        [user.city, user.country].filter(Boolean).join(", ") || user.location;
      if (userLoc) setValue("location", userLoc);
      if (user.linkedin_url || user.linkedin) {
        setValue("linkedinUrl", user.linkedin_url || user.linkedin || "");
      }
      if (user.portfolio_url || user.website || user.portfolio) {
        setValue(
          "portfolioUrl",
          user.portfolio_url || user.website || user.portfolio || "",
        );
      }
      if (user.about || user.bio) {
        setValue("aboutYourself", user.about || user.bio || "");
      }
      if (user.skills) {
        const parsedSkills: string[] = Array.isArray(user.skills)
          ? user.skills
              .map((s: any) =>
                (typeof s === "string" ? s : s?.name || "").trim(),
              )
              .filter(Boolean)
          : String(user.skills)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
        setSkillsList(parsedSkills);
        setValue("skills", parsedSkills.join(", "));
      }
    }
  }, [user, setValue]);

  // At least one file: a resume, CV or both (ApplicationFilesField).
  useEffect(() => {
    register("resumes", {
      validate: (files) => files.length > 0 || "Resume is required",
    });
  }, [register]);

  const setResumes = (files: File[]) =>
    setValue("resumes", files, { shouldValidate: true });

  const addSkillTag = (raw: string) => {
    const cleaned = raw.replace(/,/g, "").trim();
    if (!cleaned) return;
    setSkillsList((prev) => {
      if (prev.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      const next = [...prev, cleaned];
      setValue("skills", next.join(", "));
      return next;
    });
    setSkillInput("");
  };

  const removeSkillTag = (indexToRemove: number) => {
    setSkillsList((prev) => {
      const next = prev.filter((_, idx) => idx !== indexToRemove);
      setValue("skills", next.join(", "));
      return next;
    });
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkillTag(skillInput);
    } else if (e.key === "Backspace" && !skillInput && skillsList.length > 0) {
      removeSkillTag(skillsList.length - 1);
    }
  };

  const onSubmit = async (values: CustomApplyFormValues) => {
    try {
      const pendingSkill = skillInput.replace(/,/g, "").trim();
      const finalSkills = pendingSkill &&
        !skillsList.some((s) => s.toLowerCase() === pendingSkill.toLowerCase())
        ? [...skillsList, pendingSkill]
        : skillsList;

      const formData = new FormData();
      formData.append("application_type", "custom");
      formData.append("full_name", values.fullName || "");
      formData.append("email", values.email || "");
      formData.append("phone_number", values.phone || "");
      formData.append("experiences", values.experiences || "");
      formData.append("current_position", values.currentPosition || "");
      formData.append("expected_salary", values.expectedSalary || "");
      formData.append("location", values.location || "");
      formData.append("linkedin_url", values.linkedinUrl || "");
      formData.append("portfolio_url", values.portfolioUrl || "");
      formData.append("cover_letter", values.coverLetter || "");
      formData.append("about_yourself", values.aboutYourself || "");
      formData.append("skills", finalSkills.join(", ") || values.skills || "");
      values.resumes.forEach((file) => formData.append("resumes[]", file));

      if (jobId) {
        await applyUserJob({ id: jobId, data: formData }).unwrap();
      }

      toast.success("Application submitted successfully!");
      router.push(`/mu/jobs-details/${jobId}`);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to submit application");
    }
  };

  if (isJobLoading) {
    return <DetailsSkeleton />;
  }

  const companyName = job?.industry?.name || "Betopia Group Limited";

  return (
    <div className="  pb-6 md:pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT COLUMN: Job Overview ================= */}
        <div className="lg:col-span-5">
          <CustomJobApplyDetails job={job} />
        </div>

        {/* ================= RIGHT COLUMN: Application Form ================= */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-7 md:p-8 rounded-2xl border border-borderColor/80 shadow-xs">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-headerColor">
              Submit your application
            </h2>
            <p className="text-sm text-grayColor1 mt-1 mb-6">
              The following is required and will only be shared with{" "}
              {companyName}.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Row 1: Full name & Enter your email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReusableInput
                id="fullName"
                label="Full name"
                required
                placeholder="Enter full name"
                error={errors.fullName?.message}
                {...register("fullName", { required: "Full name is required" })}
                className="rounded-lg h-11! md:h-12!"
              />
              <ReusableInput
                id="email"
                label="Enter email"
                required
                type="email"
                placeholder="example@email.com"
                error={errors.email?.message}
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "Invalid email address",
                  },
                })}
                className="rounded-lg h-11! md:h-12!"
              />
            </div>

            {/* Row 2: Phone number & Experiences */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReusableInput
                id="phone"
                label="Phone number"
                type="tel"
                placeholder="+1 (555) 123-4567"
                autoComplete="tel"
                error={errors.phone?.message}
                {...register("phone")}
                className="rounded-lg h-11! md:h-12!"
              />
              <ReusableInput
                id="experiences"
                label="Experiences"
                placeholder="e.g., 1 years"
                error={errors.experiences?.message}
                {...register("experiences")}
                className="rounded-lg h-11! md:h-12!"
              />
            </div>

            {/* Row 3: Current Position, Expected Salary *, Location */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <ReusableInput
                id="currentPosition"
                label="Current Position"
                placeholder="Enter current position"
                error={errors.currentPosition?.message}
                {...register("currentPosition")}
                className="rounded-lg h-11! md:h-12!"
              />
              <ReusableInput
                id="expectedSalary"
                label="Expected Salary"
                required
                type="number"
                prefix="$"
                min={0}
                step="any"
                placeholder="50000"
                error={errors.expectedSalary?.message}
                {...register("expectedSalary", {
                  required: "Expected salary is required",
                  min: { value: 0, message: "Expected salary cannot be negative" },
                })}
                className="rounded-lg h-11! md:h-12!"
              />
              <ReusableInput
                id="location"
                label="Location"
                placeholder="Enter Location"
                error={errors.location?.message}
                {...register("location")}
                className="rounded-lg h-11! md:h-12!"
              />
            </div>

            {/* Row 4: LinkedIn URL */}
            <ReusableInput
              id="linkedinUrl"
              label="LinkedIn URL"
              placeholder="Link to LinkedIn URL"
              error={errors.linkedinUrl?.message}
              {...register("linkedinUrl")}
              className="rounded-lg h-11! md:h-12!"
            />

            {/* Row 5: Portfolio URL */}
            <ReusableInput
              id="portfolioUrl"
              label="Portfolio URL"
              placeholder="Link to portfolio URL"
              error={errors.portfolioUrl?.message}
              {...register("portfolioUrl")}
              className="rounded-lg h-11! md:h-12!"
            />

            {/* Row 6: Cover Letter (JoditEditor) */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-descriptionColor block">
                Cover Letter
              </label>
              <Controller
                name="coverLetter"
                control={control}
                render={({ field }) => (
                  <JoditEditor
                    value={field.value || ""}
                    placeholder="Add a cover letter or anything else you want to share"
                    onChange={(content) => field.onChange(content)}
                    onBlur={() => field.onBlur()}
                  />
                )}
              />
              {errors.coverLetter && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.coverLetter.message}
                </p>
              )}
            </div>

            {/* Row 7: Tell us about yourself (JoditEditor) */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-descriptionColor block">
                Tell us about yourself
              </label>
              <Controller
                name="aboutYourself"
                control={control}
                render={({ field }) => (
                  <JoditEditor
                    value={field.value || ""}
                    placeholder="Explain us about you."
                    onChange={(content) => field.onChange(content)}
                    onBlur={() => field.onBlur()}
                  />
                )}
              />
              {errors.aboutYourself && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.aboutYourself.message}
                </p>
              )}
            </div>

            {/* Row 8: Add your skills */}
            <div className="space-y-1.5">
              <label
                htmlFor="skills-tag-input"
                className="text-sm font-medium text-descriptionColor block"
              >
                Add your skills
              </label>
              <div className="flex flex-wrap items-center gap-2 min-h-[44px] md:min-h-[48px] w-full rounded-lg border border-borderColor bg-white px-3 py-2 focus-within:border-primaryColor transition-colors">
                {skillsList.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primaryColor/25 bg-primaryColor/10 px-3 py-1 text-xs font-medium text-primaryColor"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkillTag(index)}
                      aria-label={`Remove ${skill}`}
                      className="rounded-full p-0.5 text-primaryColor/80 hover:bg-primaryColor/20 hover:text-primaryColor transition cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  id="skills-tag-input"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  onBlur={() => {
                    if (skillInput.trim()) addSkillTag(skillInput);
                  }}
                  placeholder={
                    skillsList.length === 0
                      ? "Type a skill and press Enter"
                      : "Add another skill..."
                  }
                  className="flex-1 min-w-[160px] bg-transparent text-sm text-headerColor placeholder:text-grayColor1 focus:outline-none"
                />
              </div>
              {errors.skills && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.skills.message}
                </p>
              )}
            </div>

            {/* Row 9: Upload Resume/Curriculum Vitae * */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-descriptionColor block">
                Upload Resume/Curriculum Vitae{" "}
                <span className="text-redColor">*</span>
              </label>

              <ApplicationFilesField
                files={resumeFiles}
                onChange={setResumes}
                error={errors.resumes?.message}
              />
            </div>

            {/* Row 10: Submit Application Button */}
            <div className="pt-2">
              <ButtonReuseable
                type="submit"
                className="w-full bg-primaryColor! px-4! py-2!"
                disabled={isSubmittingJob}
                title={isSubmittingJob ? "Submitting..." : "Submit Application"}
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CustomApplyForm;

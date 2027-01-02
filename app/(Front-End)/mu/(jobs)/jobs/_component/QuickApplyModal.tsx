"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import ReusableInput from "@/components/reusable/InputFiled/ReusableInput";
import RootDialog from "@/components/reusable/RootDialog";
import { useApplyUserJobMutation } from "@/feature/slice/jobs/userJobSlice";
import {
  useGetMyProfileQuery,
  useGetUserProfileQuery,
} from "@/feature/slice/user/userSlice";
import emptyImage from "@/public/empty_user.jpg";
import Image from "next/image";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import ApplicationFilesField from "./ApplicationFilesField";
import { ApplyActionType } from "./JobApplyAaction";

export interface QuickApplyModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  jobData?: ApplyActionType;
  onSuccess?: () => void;
}

interface QuickApplyFormData {
  email: string;
  phone: string;
  resumes: File[];
  salaryExpectation: string;
}

function QuickApplyModal({
  open,
  setOpen,
    jobData,
  onSuccess,
}: QuickApplyModalProps) {
  // Fetch logged in user profile if available
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const { data: myProfileData } = useGetMyProfileQuery("profile");
  const [applyUserJob, { isLoading: isApplying }] = useApplyUserJobMutation();

  const user = userProfileData?.user || myProfileData?.data;
  const userName =
    user?.name ||
    (user?.first_name
      ? `${user.first_name} ${user.last_name || ""}`.trim()
      : null) ||
    "Your name";

  const userHeadline =
    user?.title ||
    user?.headline ||
    user?.about ||
    "";

  const userAvatar = user?.profile_image_url || emptyImage;
  const userEmail = user?.email || "";
  const userPhone = user?.phone || "";

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuickApplyFormData>({
    defaultValues: {
      email: "",
      phone: "",
      resumes: [],
      salaryExpectation: "",
    },
  });

  const resumeFiles = useWatch({ control, name: "resumes" });

  // Pre-fill user data when available
  useEffect(() => {
    if (userEmail) {
      setValue("email", userEmail);
    }
    if (userPhone) {
      setValue("phone", userPhone);
    }
  }, [userEmail, userPhone, setValue]);

  // At least one file: a resume, CV or both (ApplicationFilesField).
  useEffect(() => {
    register("resumes", {
      validate: (files) => files.length > 0 || "Resume is required",
    });
  }, [register]);

  const setResumes = (files: File[]) =>
    setValue("resumes", files, { shouldValidate: true });

  const onSubmit = async (values: QuickApplyFormData) => {
    try {
      if (jobData?.jobId) {
        const formData = new FormData();
        formData.append("application_type", "quick");
        formData.append("email", values.email);
        formData.append("phone_number", values.phone);
        formData.append("expected_salary", values.salaryExpectation);
        values.resumes.forEach((file) => formData.append("resumes[]", file));

        await applyUserJob({ id: jobData?.jobId, data: formData }).unwrap();
      }

      toast.success("Application submitted successfully!");
      reset();
      setOpen(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to submit application");
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      className="max-w-135! rounded-2xl! overflow-hidden"
      ariaLabel={`Apply to ${jobData?.industry_name || "Company"}?`}
    >
      <div className="flex h-[85vh] max-h-[85vh] min-w-0 flex-col bg-white">
        {/* Fixed Header (Does not scroll) */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-borderColor/60 pr-12 shrink-0">
          <h3 className="text-lg sm:text-xl font-bold text-headerColor">
            Apply to {jobData?.industry_name || "Company"}?
          </h3>
        </div>

        {/* Form container */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable Fields area */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 sm:px-6 py-4">
            {/* Contact info section */}
            <div>
              <h4 className="text-sm font-semibold text-headerColor mb-3">
                Contact info:
              </h4>
              <div className="flex items-start gap-3">
                <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border border-gray-100 bg-gray-50">
                  <Image
                    src={userAvatar}
                    alt={userName}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h5 className="text-sm font-semibold text-headerColor leading-snug">
                    {userName}
                  </h5>
                  {userHeadline && (
                    <p className="text-xs text-grayColor1 leading-relaxed mt-0.5 line-clamp-3">
                      {userHeadline}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Enter your email using ReusableInput */}
            <ReusableInput
              id="email"
              label="Enter your email"
              type="email"
              placeholder="example@email.com"
              required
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

            {/* Enter your Phone using ReusableInput */}
            <ReusableInput
              id="phone"
              label="Enter your Phone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              autoComplete="tel"
              required
              error={errors.phone?.message}
              {...register("phone", {
                required: "Phone number is required",
              })}
              className="rounded-lg h-11! md:h-12!"
            />

            {/* Upload Resume/Curriculum Vitae */}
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

            {/* Additional Questions */}
            <div className="space-y-2 pt-1">
              <h4 className="text-sm sm:text-base font-semibold text-headerColor">
                Additional Questions
              </h4>
              <ReusableInput
                id="salaryExpectation"
                label="Your Salary Expectation?"
                placeholder="50000"
                prefix="$"
                inputMode="decimal"
                required
                error={errors.salaryExpectation?.message}
                {...register("salaryExpectation", {
                  required: "Salary expectation is required",
                  pattern: {
                    value: /^\d+(\.\d{1,2})?$/,
                    message: "Enter the amount in numbers only, e.g. 50000",
                  },
                })}
                className="rounded-lg h-11! md:h-12!"
              />
            </div>
          </div>

          {/* Fixed Footer Buttons (Does not scroll) */}
          <div className="shrink-0 border-t border-borderColor px-5 sm:px-6 py-3.5 sm:py-4 flex items-center justify-end gap-3 bg-white">
            <ButtonReuseable
              className="bg-white! py-2! px-4! text-grayColor1! border border-gray2Color!"
              title="Cancel"
              onClick={() => setOpen(false)}
            />

            <ButtonReuseable
              type="submit"
              className="px-4! py-2! bg-primaryColor!"
              disabled={isSubmitting || isApplying}
              title={
                isSubmitting || isApplying ? "Submitting..." : "Submit Now"
              }
            />
          </div>
        </form>
      </div>
    </RootDialog>
  );
}

export default QuickApplyModal;

"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import CreatableSelectField from "@/components/reusable/InputFiled/CreatableSelectField";
import ReusableInput from "@/components/reusable/InputFiled/ReusableInput";
import {
  setStep,
  updateFormData,
} from "@/feature/slice/onboarding/onboardingSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { countries } from "@/public/demoData/RealData";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import OnboardingWrapper from "../_component/OnboardingWrapper";

interface StepOneData {
  first_name: string;
  last_name: string;
  title: string;
  country: string;
  postal_code: string;
}

function Page() {
  const onboardingData = useSelector(
    (state: { onboarding?: { formData?: Partial<StepOneData> } }) =>
      state.onboarding?.formData,
  );
  const { data: meData } = useGetUserProfileQuery(undefined);
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<StepOneData>({
    defaultValues: {
      first_name: onboardingData?.first_name || "",
      last_name: onboardingData?.last_name || "",
      title: onboardingData?.title || "",
      country: onboardingData?.country || "",
      postal_code: onboardingData?.postal_code || "",
    },
  });
  const router = useRouter();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const hasPrefilledFromMe = useRef(false);

  useEffect(() => {
    if (hasPrefilledFromMe.current) return;
    const userObj = meData?.data ?? meData?.user ?? meData;
    if (!userObj) return;

    const firstName = userObj?.first_name ? String(userObj.first_name).trim() : "";
    const lastName = userObj?.last_name ? String(userObj.last_name).trim() : "";

    if (firstName && !getValues("first_name")) {
      setValue("first_name", firstName);
    }
    if (lastName && !getValues("last_name")) {
      setValue("last_name", lastName);
    }
    hasPrefilledFromMe.current = true;
  }, [meData, getValues, setValue]);

  const onSubmit = (data: StepOneData) => {
    setIsLoading(true);
    dispatch(
      updateFormData({
        ...data,
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        title: data.title.trim(),
        postal_code: data.postal_code.trim(),
      }),
    );
    dispatch(setStep(2));
    router.push("/onboarding/step-two");
  };

  return (
    <div>
      <OnboardingWrapper
        title="Personalize your Mind Unite profile"
        description="Tell us your name, title, and location to get started."
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-7 lg:mt-9 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <ReusableInput
                id="first_name"
                label="First Name"
                required
                type="text"
                placeholder="Enter your first name"
                {...register("first_name", {
                  required: "First name is required",
                })}
                className="rounded-lg"
              />
              {errors.first_name && (
                <span className="text-xs text-red-500 mt-1 block">
                  {errors.first_name.message}
                </span>
              )}
            </div>

            <div>
              <ReusableInput
                id="last_name"
                label="Last Name"
                required
                type="text"
                placeholder="Enter your last name"
                {...register("last_name", {
                  required: "Last name is required",
                })}
                className="rounded-lg"
              />
              {errors.last_name && (
                <span className="text-xs text-red-500 mt-1 block">
                  {errors.last_name.message}
                </span>
              )}
            </div>
          </div>

          <div>
            <ReusableInput
              id="title"
              label="Title"
              required
              type="text"
              placeholder="e.g. Psychology Major, Neurologist, Lab Director, etc."
              {...register("title", {
                required: "Title is required",
                maxLength: {
                  value: 120,
                  message: "Title must be at most 120 characters",
                },
              })}
              className="rounded-lg"
            />
            {errors.title && (
              <span className="text-xs text-red-500 mt-1 block">
                {errors.title.message}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 text-sm font-medium text-headerColor">
                Country/Region <span className="text-red-500">*</span>
              </label>
              <Controller
                control={control}
                name="country"
                rules={{
                  required: "Country is required",
                  validate: (value) =>
                    countries.some((c) => c?.country === value) ||
                    "Please select a country from the list",
                }}
                render={({ field }) => (
                  <CreatableSelectField
                    placeholder="Select Country/Region"
                    value={field.value || undefined}
                    onChange={field.onChange}
                    options={countries
                      .filter((country) => Boolean(country?.country))
                      .map((country) => ({
                        value: country.country,
                        label: country.country,
                      }))}
                    className="w-full h-12! md:h-13! rounded-md"
                  />
                )}
              />
              {errors.country && (
                <span className="text-xs text-red-500 mt-1 block">
                  {errors.country.message}
                </span>
              )}
            </div>

            <div>
              <ReusableInput
                id="postal_code"
                label="Postal/Zip Code (Optional)"
                type="text"
                placeholder="Enter your postal code"
                {...register("postal_code")}
                className="rounded-lg"
              />
            </div>
          </div>

          <ButtonReuseable
            type="submit"
            loading={isLoading}
            sendingMsg="Saving..."
            title="Continue"
            className="w-full lg:py-4!"
          />
        </form>
      </OnboardingWrapper>
    </div>
  );
}

export default Page;

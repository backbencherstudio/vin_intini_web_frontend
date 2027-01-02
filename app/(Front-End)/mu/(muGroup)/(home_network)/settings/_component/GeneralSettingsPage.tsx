"use client";

import { Ban, ChevronRight } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";

import CreatableSelectField from "@/components/reusable/InputFiled/CreatableSelectField";
import ReusableInput from "@/components/reusable/InputFiled/ReusableInput";

import ButtonReuseable from "@/components/reusable/CustomButton";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import {
  useGeneralPrivacySettingUpdateMutation,
  useGeneralSettingUpdateMutation,
  useGetAllStatesQuery,
} from "@/feature/slice/settingSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { countries } from "@/public/demoData/RealData";
import { LockIcon, ProfileVisibiltyIcon } from "@/public/svgIcons/Icons";
import { BsKey } from "react-icons/bs";
import { LuEyeOff } from "react-icons/lu";
import GeneralSettingHeader from "./GeneralSettingHeader";

export type GeneralSettingsFormValues = {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  address: string;
  state: string;
  country: string;
  postal_code: string;
  privacy_profile_activity: string;
  privacy_profile_visibility: string;
  profile_viewing_mode: string;
};

const countryOptions = countries.map((c) => ({
  value: c.country,
  label: c.country,
}));

const visibilityOptions1 = [
  { value: "everyone", label: "Everyone" },
  { value: "only_connected", label: "Only Connections" },
  { value: "nobody", label: "Only Me" },
];
/** The fields Save Changes sends (the privacy choices save on their own). */
const PERSONAL_FIELDS = [
  "first_name",
  "last_name",
  "mobile",
  "address",
  "state",
  "country",
  "postal_code",
] as const;

// How you appear when you view someone's profile, like LinkedIn's profile viewing options.
const profileViewingOptions = [
  { value: "full", label: "Your name and headline" },
  { value: "semi_private", label: "Headline only" },
  { value: "private", label: "Private mode" },
];

const visibilityOptions = [
  { value: "everyone", label: "Everyone" },
  { value: "nobody", label: "Only Me" },
];

export default function GeneralSettingsPage() {
  const { data } = useGetUserProfileQuery("user");
  const { data: statesData } = useGetAllStatesQuery("states");
  const user = data?.user;
  const profile = user?.profile;

  const stateOptions = (statesData?.data || []).map((s: any) => ({
    value: s.name,
    label: s.name,
  }));

  const stateIdByName: Record<string, number> = {};
  (statesData?.data || []).forEach((s: any) => {
    stateIdByName[s.name] = s.id;
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<GeneralSettingsFormValues>({
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      mobile: "",
      address: "",
      state: "",
      country: "",
      postal_code: "",
      privacy_profile_activity: "",
      privacy_profile_visibility: "",
      profile_viewing_mode: "full",
    },
  });
  // The values as last loaded from the server (it reloads them after a save).
  const loadedValues = useMemo<GeneralSettingsFormValues | null>(() => {
    if (!user) return null;

    const rawState = profile?.state;
    const stateName =
      typeof rawState === "object" && rawState !== null
        ? rawState.name || ""
        : rawState || "";

    return {
      first_name: user?.first_name || "",
      last_name: user?.last_name || "",
      email: user?.email || "",
      mobile: user?.mobile || "",
      address: profile?.address || "",
      state: stateName,
      country:
        typeof profile?.country === "object" && profile?.country !== null
          ? profile.country.name || ""
          : profile?.country || "",
      postal_code: profile?.postal_code || "",
      privacy_profile_activity: profile?.privacy_profile_activity || "",
      privacy_profile_visibility: profile?.privacy_profile_visibility || "",
      profile_viewing_mode: profile?.profile_viewing_mode || "full",
    };
  }, [user, profile]);

  useEffect(() => {
    if (loadedValues) reset(loadedValues);
  }, [loadedValues, reset]);

  // Save Changes is for the personal fields only: the privacy choices save on their own
  // as soon as they change, so they never enable it. Compared here with the loaded
  // values (react-hook-form's dirtyFields stayed set after typing the old value back).
  const currentPersonal = useWatch({ control, name: [...PERSONAL_FIELDS] });
  const hasUnsavedChanges =
    loadedValues !== null &&
    currentPersonal.some(
      (value, index) =>
        String(value ?? "") !==
        String(loadedValues[PERSONAL_FIELDS[index]] ?? ""),
    );

  const [generalSettingUpdate] = useGeneralSettingUpdateMutation();
  const [generalPrivacySettingUpdate] =
    useGeneralPrivacySettingUpdateMutation();

  const onSubmit = async (formData: GeneralSettingsFormValues) => {
    try {
      const rawState = profile?.state;
      const currentState =
        typeof rawState === "object" && rawState !== null
          ? rawState.name || formData.state
          : formData.state;
      const stateId =
        stateIdByName[formData.state] ||
        (typeof rawState === "object" && rawState !== null
          ? rawState.id
          : null);

      await generalSettingUpdate({
        data: {
          first_name: formData.first_name,
          last_name: formData.last_name,
          mobile: formData.mobile,
          address: formData.address,
          state_id: stateId,
          country: formData.country,
          postal_code: formData.postal_code,
        },
      }).unwrap();
      toast.success("Settings saved successfully!");
    } catch (error) {
      toast.error("Failed to update settings.");
    }
  };

  const handlePrivacyChange = async (
    fieldName:
      | "privacy_profile_activity"
      | "privacy_profile_visibility"
      | "profile_viewing_mode",
    value: string,
    previousValue: string,
  ) => {
    try {
      await generalPrivacySettingUpdate({
        data: { [fieldName]: value },
      }).unwrap();
      toast.success("Privacy updated!");
    } catch (error: any) {
      // Not saved: show the old value again instead of the one that was refused.
      setValue(fieldName, previousValue);
      toast.error(
        error?.data?.requires_trusted_session
          ? "Confirm this login first: use the link in your security alert email, or approve it from a device you have already confirmed. Then try again."
          : error?.data?.message || "Failed to update privacy.",
        { duration: 6000 },
      );
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* ----------------- Top Header Section -----------------
          Sticks under the site navbar (64px on phones, 70px from md), so Save Changes
          stays in reach while the long form scrolls. */}
      <div className="sticky top-16 md:top-[70px] z-30 -mt-3 flex flex-row items-center justify-between gap-4 border-b border-borderColor bg-whiteColor min-h-[66px] pt-3 pb-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-headerColor leading-tight">
            Personal Settings
          </h1>
          <p className="text-sm text-descriptionColor mt-1">
            Manage your account, privacy, and preferences.
          </p>
        </div>

        <ButtonReuseable
          type="button"
          onClick={handleSubmit(onSubmit)}
          disabled={!hasUnsavedChanges}
          loading={isSubmitting}
          title="Save Changes"
          sendingMsg={"Saving..."}
          className="disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none disabled:active:scale-100"
        />
      </div>
      <div className="bg-white border border-borderColor rounded-lg p-4 md:p-6 ">
        <GeneralSettingHeader data={data} />
      </div>

      {/* ----------------- Personal Settings Form Card ----------------- */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white border border-borderColor rounded-lg p-4 md:p-6 ">
          <h2 className="text-xl md:text-2xl font-bold text-headerColor mb-5">
            Personal Settings
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
            {/* First Name */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                First Name <span className="text-redColor">*</span>
              </label>
              <ReusableInput
                id="first_name"
                placeholder="First Name"
                {...register("first_name", { required: "First name is required" })}
                className={`h-11 rounded-lg border-gray-200 bg-white ${errors.first_name ? "border-redColor" : "border-gray-200"}`}
              />
              {errors.first_name && (
                <p className="text-redColor text-sm mt-1">
                  {errors.first_name.message}
                </p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Last Name <span className="text-redColor">*</span>
              </label>
              <ReusableInput
                id="last_name"
                placeholder="Last Name"
                {...register("last_name", { required: "Last name is required" })}
                className={`h-11 rounded-lg border-gray-200 bg-white ${errors.last_name ? "border-redColor" : "border-gray-200"}`}
              />
              {errors.last_name && (
                <p className="text-redColor text-sm mt-1">
                  {errors.last_name.message}
                </p>
              )}
            </div>

            {/* User Email */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Email <span className="text-redColor">*</span>
              </label>
              <ReusableInput
                id="email"
                type="email"
                disabled={true}
                placeholder="User Email"
                {...register("email")}
                className="h-11 rounded-lg disabled:cursor-not-allowed disabled:bg-bgColor/60 disabled:text-descriptionColor border-gray-200 bg-white"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Phone Number
              </label>
              <ReusableInput
                id="mobile"
                placeholder="Phone Number"
                {...register("mobile")}
                className="h-11 rounded-lg border-gray-200 bg-white"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Address
              </label>
              <ReusableInput
                id="address"
                placeholder="Address"
                {...register("address")}
                className="h-11 rounded-lg border-gray-200 bg-white"
              />
            </div>

            {/* State Select */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                State
              </label>
              <Controller
                name="state"
                control={control}
                render={({ field }) => (
                  <CreatableSelectField
                    value={field.value || undefined}
                    onChange={field.onChange}
                    options={stateOptions}
                    placeholder="Select State"
                    className="h-11 w-full [&_.ant-select-selector]:h-11! [&_.ant-select-selector]:rounded-lg! [&_.ant-select-selector]:border-gray-200! [&_.ant-select-selector]:px-3!"
                  />
                )}
              />
            </div>

            {/* Country Select */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Country
              </label>
              <Controller
                name="country"
                control={control}
                render={({ field }) => (
                  <CreatableSelectField
                    value={field.value || undefined}
                    onChange={field.onChange}
                    options={countryOptions}
                    placeholder="Select Country"
                    className="h-11 w-full [&_.ant-select-selector]:h-11! [&_.ant-select-selector]:rounded-lg! [&_.ant-select-selector]:border-gray-200! [&_.ant-select-selector]:px-3!"
                  />
                )}
              />
            </div>

            {/* Postal Code */}
            <div>
              <label className="block text-sm font-semibold text-descriptionColor mb-1.5">
                Postal Code
              </label>
              <ReusableInput
                id="postal_code"
                placeholder="Postal Code"
                {...register("postal_code")}
                className="h-11 rounded-lg border-gray-200 bg-white"
              />
            </div>
          </div>
        </div>
      </form>
      {/* ----------------- Privacy Settings Card ----------------- */}
      <div className="bg-white border border-borderColor rounded-lg p-4 md:p-6 ">
        <h2 className="text-lg font-bold text-gray-900 mb-5">Privacy</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Privacy Settings (Dropdown Card) */}
          <div className="border border-borderColor rounded-md p-2 md:p-4 flex items-center justify-between gap-3 hover:border-gray-300 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="">
                <LockIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-semibold text-gray-900">
                  Privacy Settings
                </h3>
                <p className="text-xs leading-snug text-gray-500">
                  Who can see your profile and activity
                </p>
              </div>
            </div>

            <div className="w-36 shrink-0">
              <Controller
                name="privacy_profile_activity"
                control={control}
                render={({ field }) => (
                  <SelecteInputField
                    value={field.value ?? ""}
                    onChange={(val) => {
                      const previousValue = field.value;
                      field.onChange(val);
                      handlePrivacyChange("privacy_profile_activity", val, previousValue);
                    }}
                    options={visibilityOptions1}
                    placeholder="Select"
                    className="h-9 w-full [&_.ant-select-selector]:h-9! [&_.ant-select-selector]:rounded-lg! [&_.ant-select-selector]:border-gray-200!"
                  />
                )}
              />
            </div>
          </div>

          {/* 2. Profile Visibility (Dropdown Card) */}
          <div className="border border-borderColor rounded-md p-2 md:p-4 flex items-center justify-between gap-3 hover:border-gray-300 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className=" ">
                <ProfileVisibiltyIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-semibold text-gray-900">
                  Profile Visibility
                </h3>
                <p className="text-xs leading-snug text-gray-500">
                  Manage your profile in search results
                </p>
              </div>
            </div>

            <div className="w-36 shrink-0">
              <Controller
                name="privacy_profile_visibility"
                control={control}
                render={({ field }) => (
                  <SelecteInputField
                    value={field.value ?? ""}
                    onChange={(val) => {
                      const previousValue = field.value;
                      field.onChange(val);
                      handlePrivacyChange("privacy_profile_visibility", val, previousValue);
                    }}
                    options={visibilityOptions}
                    placeholder="Select"
                    className="h-9 w-full [&_.ant-select-selector]:h-9! [&_.ant-select-selector]:rounded-lg! [&_.ant-select-selector]:border-gray-200!"
                  />
                )}
              />
            </div>
          </div>

          {/* 3. Profile viewing options (Dropdown Card). The longer labels need the
              dropdown under the text on a phone. */}
          <div className="border border-borderColor rounded-md p-2 md:p-4 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between hover:border-gray-300 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="">
                <LuEyeOff className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-semibold text-gray-900">
                  Profile Viewing Options
                </h3>
                <p className="text-xs leading-snug text-gray-500">
                  How you appear when you view other profiles
                </p>
              </div>
            </div>

            <div className="w-full shrink-0 sm:w-52">
              <Controller
                name="profile_viewing_mode"
                control={control}
                render={({ field }) => (
                  <SelecteInputField
                    value={field.value || "full"}
                    onChange={(val) => {
                      const previousValue = field.value;
                      field.onChange(val);
                      handlePrivacyChange("profile_viewing_mode", val, previousValue);
                    }}
                    options={profileViewingOptions}
                    placeholder="Select"
                    className="h-9 w-full [&_.ant-select-selector]:h-9! [&_.ant-select-selector]:rounded-lg! [&_.ant-select-selector]:border-gray-200!"
                  />
                )}
              />
            </div>
          </div>

          {/* 4. Block Lists (Navigation Card) */}
          {/* <div
            onClick={() => {
           
            }}
            className="border border-gray-200/80 rounded-md p-2 md:p-4 flex items-center justify-between gap-3 hover:border-gray-300 hover:bg-gray-50/50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="">
                <Ban className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-semibold text-gray-900">
                  Block Lists
                </h3>
                <p className="text-xs leading-snug text-gray-500">
                  See your blacklists in mind unite platform
                </p>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-transform group-hover:translate-x-0.5 shrink-0" />
          </div> */}

          {/* 4. Change Password (Navigation Card) */}
          {/* <div
            onClick={() => {
           
            }}
            className="border border-gray-200/80 rounded-md p-2 md:p-4 flex items-center justify-between gap-3 hover:border-gray-300 hover:bg-gray-50/50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="">
                <BsKey className="w-6 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-semibold text-headerColor">
                  Change Password
                </h3>
                <p className="text-xs leading-snug text-gray-500">
                  Update your password regularly to keep your account secure.
                </p>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-transform group-hover:translate-x-0.5 shrink-0" />
          </div> */}
        </div>
      </div>
    </div>
  );
}

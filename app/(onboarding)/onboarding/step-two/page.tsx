"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import Loading from "@/components/reusable/Loader";
import {
  updateFormData,
} from "@/feature/slice/onboarding/onboardingSlice";
import { useProfileSetupMutation } from "@/feature/slice/user/userSlice";
import {
  ClinicalIcon,
  IndustryIcon,
  ProfessionalIcon,
  ResearcherIcon,
  StudentIcon,
} from "@/public/svgIcons/Icons";
import { useRouter } from "next/navigation";
import type { ComponentType } from "react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import OnboardingWrapper from "../../_component/OnboardingWrapper";

interface RoleOption {
  id: number;
  title: string;
  subtitle: string;
  Icon: ComponentType<{ className?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 0,
    title: "High School Student",
    subtitle:
      "High School Student exploring a future as a PSYC/NSCI Undergrad Student",
    Icon: StudentIcon,
  },
  {
    id: 1,
    title: "College/University Student",
    subtitle: "Undergrad/Grad Student exploring PSYC/NSCI education, etc.",
    Icon: StudentIcon,
  },
  {
    id: 2,
    title: "Early-Career Professional",
    subtitle: "Undergrad Degree, Post-Bacc, Entry-Level Clinician, Researcher",
    Icon: ProfessionalIcon,
  },
  {
    id: 3,
    title: "Academic/Researcher",
    subtitle: "Professor; Lab Director; Postdoc; Research Assistant, etc.",
    Icon: ResearcherIcon,
  },
  {
    id: 4,
    title: "Clinical Professional",
    subtitle: "Psychologist, Psychiatrist; Neurologist; Neurosurgeon; etc.",
    Icon: ClinicalIcon,
  },
  {
    id: 5,
    title: "Industry/Organization",
    subtitle: "Biotech Co; Pharma Co; Professional Publication, etc.",
    Icon: IndustryIcon,
  },
];

function parseSelectedProfessions(rawProfession: unknown): RoleOption[] {
  const list = Array.isArray(rawProfession)
    ? rawProfession.map((item) => String(item).trim())
    : typeof rawProfession === "string"
      ? rawProfession.split(",").map((item) => item.trim())
      : [];

  return ROLE_OPTIONS.filter((option) => list.includes(option.title));
}

function Page() {
  const onboardingData = useSelector(
    (state: {
      onboarding?: {
        formData?: {
          first_name?: string;
          last_name?: string;
          title?: string;
          country?: string;
          postal_code?: string;
          profession?: string | string[];
        };
      };
    }) => state.onboarding?.formData,
  );

  const [selectedOptions, setSelectedOptions] = useState<RoleOption[]>(() =>
    parseSelectedProfessions(onboardingData?.profession),
  );
  const router = useRouter();
  const dispatch = useDispatch();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [profileSetup, { isLoading: isSubmitting }] =
    useProfileSetupMutation();

  const toggleSelection = (option: RoleOption) => {
    setSelectedOptions((previous) => {
      const alreadySelected = previous.some((item) => item.id === option.id);
      if (alreadySelected) {
        return previous.filter((item) => item.id !== option.id);
      }
      return [...previous, option];
    });
  };

  const handleCompleteOnboarding = async () => {
    if (selectedOptions.length === 0) return;

    if (
      !onboardingData?.first_name ||
      !onboardingData?.last_name ||
      !onboardingData?.title ||
      !onboardingData?.country
    ) {
      toast.error("Please complete Step 1 details first.");
      router.replace("/onboarding");
      return;
    }

    const profession = selectedOptions.map((item) => item.title).join(",");
    dispatch(updateFormData({ profession }));

    try {
      const formData = new FormData();
      formData.set("first_name", String(onboardingData.first_name));
      formData.set("last_name", String(onboardingData.last_name));
      formData.set("title", String(onboardingData.title));
      formData.set("country", String(onboardingData.country));
      if (onboardingData?.postal_code) {
        formData.set("postal_code", String(onboardingData.postal_code));
      }
      formData.set("profession", profession);
      formData.set("notify_jobs", "true");
      formData.set("notify_publications", "true");
      formData.set("notify_residency", "true");
      formData.set("notify_offers", "true");

      const result = await profileSetup(formData).unwrap();
      setIsRedirecting(true);
      toast.success(
        result?.message || "Welcome to Mind Unite! Your profile is ready.",
      );
      if (typeof window !== "undefined") {
        window.location.replace("/mu/home?setup=welcome");
      } else {
        router.replace("/mu/home?setup=welcome");
      }
    } catch (error: unknown) {
      const err = error as {
        data?: { message?: string; errors?: Record<string, string[]> };
      };
      const firstError = err?.data?.errors
        ? Object.values(err.data.errors).flat().find(Boolean)
        : undefined;
      toast.error(
        firstError ||
          err?.data?.message ||
          "Failed to complete profile setup. Please try again.",
      );
    }
  };

  if (isRedirecting) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
        <Loading text="Redirecting to Mind Unite..." />
      </div>
    );
  }

  return (
    <div>
      <OnboardingWrapper
        title="Welcome to Mind Unite!"
        description="Select all roles that apply."
      >
        <div className="mt-7 lg:mt-10 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ROLE_OPTIONS.map((option) => {
              const isSelected = selectedOptions.some(
                (item) => item.id === option.id,
              );
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => toggleSelection(option)}
                  className={`w-full text-left hover:shadow-md p-4 border cursor-pointer flex-col flex justify-start rounded-lg transition-colors ${
                    isSelected
                      ? "border-buttonColor bg-buttonColor/8! ring-2 ring-buttonColor/20"
                      : "border-borderColor bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-md bg-primaryColor/10 flex items-center justify-center shrink-0 mt-0.5">
                      <option.Icon className="w-5 h-5 text-primaryColor" />
                    </div>
                    <div>
                      <p className="text-lg leading-[140%] font-semibold text-headerColor">
                        {option.title}
                      </p>
                      <p className="text-sm text-descriptionColor mt-1 leading-5">
                        {option.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs text-descriptionColor sm:text-sm">
            Please finish setting up your profile for your customized information
            feed.
          </p>

          <ButtonReuseable
            type="button"
            onClick={handleCompleteOnboarding}
            loading={isSubmitting || isRedirecting}
            sendingMsg={isRedirecting ? "Redirecting..." : "Setting up..."}
            title="Finish Setup"
            disabled={selectedOptions.length === 0 || isRedirecting}
            className="w-full lg:py-4!"
          />
        </div>
      </OnboardingWrapper>
    </div>
  );
}

export default Page;

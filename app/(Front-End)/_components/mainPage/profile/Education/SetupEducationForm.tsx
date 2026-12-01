"use client";

import CreatableSelectField from "@/components/reusable/InputFiled/CreatableSelectField";
import RootDialog from "@/components/reusable/RootDialog";
import {
  useAddStudyMutation,
  useGetInstitutionSuggestionsQuery,
  useUpdateStudyMutation,
} from "@/feature/slice/user/studySlice";
import { EducationType } from "@/lib/type";
import { monthOptions, yearOptions } from "@/public/demoData/RealData";
import { CheckCircle2, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";

export type SetupEducationFormValues = {
  degree: string;
  field_study: string;
  institution: string;
  start_month: string;
  start_year: string;
  end_month: string;
  end_year: string;
  is_current: boolean;
};

type SetupEducationFormProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
  initialValues?: EducationType;
  existingEducationCount?: number;
  onSaved?: () => void;
};

type OptionType = {
  value: string;
  label: string;
};

type GroupedOptionType = {
  label: string;
  options: OptionType[];
};

const STEP_FOUR_DEGREE_OPTIONS: OptionType[] = [
  { value: "Other", label: "Other" },
  { value: "High School", label: "High School" },
  { value: "Associates Degree", label: "Associates Degree" },
  { value: "Bachelor's Degree", label: "Bachelor's Degree" },
  { value: "Master's Degree", label: "Master's Degree" },
  { value: "PsyD", label: "PsyD" },
  { value: "PhD", label: "PhD" },
  { value: "DO", label: "DO" },
  { value: "MD", label: "MD" },
  { value: "MD-DO", label: "MD-DO" },
  { value: "MD-PhD", label: "MD-PhD" },
];

const FIELD_OF_STUDY_OPTIONS: GroupedOptionType[] = [
  {
    label: "Other",
    options: [{ value: "Other", label: "Other" }],
  },
  {
    label: "Psychology",
    options: [
      { value: "Psychology", label: "Psychology" },
      { value: "Clinical Psychology", label: "Clinical Psychology" },
      { value: "Counseling Psychology", label: "Counseling Psychology" },
      { value: "Abnormal Psychology", label: "Abnormal Psychology" },
      { value: "Developmental Psychology", label: "Developmental Psychology" },
      { value: "Educational Psychology", label: "Educational Psychology" },
      { value: "Personality Psychology", label: "Personality Psychology" },
      { value: "Behavioral Psychology", label: "Behavioral Psychology" },
      { value: "Cross-cultural Psychology", label: "Cross-cultural Psychology" },
      { value: "Experimental Psychology", label: "Experimental Psychology" },
      { value: "Cognitive Psychology", label: "Cognitive Psychology" },
      { value: "Biopsychology", label: "Biopsychology" },
    ],
  },
  {
    label: "Counseling",
    options: [
      { value: "Counseling", label: "Counseling" },
      { value: "Mental Health Counseling", label: "Mental Health Counseling" },
      {
        value: "Marriage and Family Therapy",
        label: "Marriage and Family Therapy",
      },
      { value: "School Counseling", label: "School Counseling" },
      { value: "Educational Counseling", label: "Educational Counseling" },
      {
        value: "Rehabilitation Counseling",
        label: "Rehabilitation Counseling",
      },
      {
        value: "Substance Abuse Counseling",
        label: "Substance Abuse Counseling",
      },
      {
        value: "Child and Adolescent Counseling",
        label: "Child and Adolescent Counseling",
      },
    ],
  },
  {
    label: "Neuroscience",
    options: [
      { value: "Neuroscience", label: "Neuroscience" },
      {
        value: "Molecular and Cellular Neuroscience",
        label: "Molecular and Cellular Neuroscience",
      },
      {
        value: "Neurophysiology, Neuroanatomy",
        label: "Neurophysiology, Neuroanatomy",
      },
      {
        value: "Developmental Neuroscience",
        label: "Developmental Neuroscience",
      },
      {
        value: "Computational Neuroscience",
        label: "Computational Neuroscience",
      },
      { value: "Clinical Neuroscience", label: "Clinical Neuroscience" },
      { value: "Neuroengineering", label: "Neuroengineering" },
      { value: "Neurogenetics", label: "Neurogenetics" },
      { value: "Neuroeconomics", label: "Neuroeconomics" },
    ],
  },
  {
    label: "Psychiatry",
    options: [
      { value: "Addiction Psychiatry", label: "Addiction Psychiatry" },
      { value: "Forensic Psychiatry", label: "Forensic Psychiatry" },
      { value: "Neuropsychiatry", label: "Neuropsychiatry" },
      {
        value: "Child and Adolescent Psychiatry",
        label: "Child and Adolescent Psychiatry",
      },
      { value: "Geriatric Psychiatry", label: "Geriatric Psychiatry" },
      {
        value: "Consultation-Liaison Psychiatry",
        label: "Consultation-Liaison Psychiatry",
      },
      { value: "Sleep Psychiatry", label: "Sleep Psychiatry" },
      { value: "Pain Psychiatry", label: "Pain Psychiatry" },
    ],
  },
];

const MONTH_INDEX_MAP: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

function toFormValues(initialValues?: EducationType): SetupEducationFormValues {
  const cleanedFieldStudy = initialValues?.field_study
    ? initialValues.field_study.replace(/^Generic degree in\s+/i, "")
    : "";

  return {
    degree: initialValues?.degree || "",
    field_study: cleanedFieldStudy,
    institution: initialValues?.institution?.name || "",
    start_month: initialValues?.start_month || "",
    start_year: initialValues?.start_year
      ? String(initialValues.start_year)
      : "",
    end_month: initialValues?.is_current
      ? ""
      : initialValues?.end_month || "",
    end_year: initialValues?.is_current
      ? ""
      : initialValues?.end_year
        ? String(initialValues.end_year)
        : "",
    is_current: Boolean(initialValues?.is_current),
  };
}

function SetupEducationForm({
  open,
  setOpen,
  initialValues,
  existingEducationCount = 0,
  onSaved,
}: SetupEducationFormProps) {
  const { data: schoolData } =
    useGetInstitutionSuggestionsQuery("school-suggestions");
  const [error, setError] = useState<string | null>(null);
  const [showAddAnotherPrompt, setShowAddAnotherPrompt] = useState(false);
  const [baseEducationCount] = useState(() =>
    Number.isFinite(existingEducationCount) ? existingEducationCount : 0,
  );
  const [savedCountInSession, setSavedCountInSession] = useState(0);
  const totalSavedDegrees = baseEducationCount + savedCountInSession;
  const [addStudy, { isLoading }] = useAddStudyMutation();
  const [updateStudy, { isLoading: isUpdating }] = useUpdateStudyMutation();

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<SetupEducationFormValues>({
    defaultValues: toFormValues(initialValues),
  });

  useEffect(() => {
    if (!open) return;
    reset(toFormValues(initialValues));
  }, [open, initialValues, reset]);

  const isCurrent = watch("is_current");

  useEffect(() => {
    if (isCurrent) {
      setValue("end_month", "");
      setValue("end_year", "");
      clearErrors(["end_month", "end_year"]);
    }
  }, [isCurrent, setValue, clearErrors]);

  const institutionOptions = useMemo<OptionType[]>(() => {
    const seen = new Map<string, OptionType>();
    const items = Array.isArray(schoolData?.data) ? schoolData.data : [];
    for (const item of items) {
      const name = typeof item?.name === "string" ? item.name.trim() : "";
      if (name && !seen.has(name.toLowerCase())) {
        seen.set(name.toLowerCase(), { value: name, label: name });
      }
    }
    return Array.from(seen.values());
  }, [schoolData?.data]);

  const onSubmit = async (values: SetupEducationFormValues) => {
    setError(null);

    const startMonthIdx = MONTH_INDEX_MAP[values.start_month.toLowerCase()];
    const startYearNum = Number(values.start_year);
    if (startMonthIdx !== undefined && startYearNum) {
      const now = new Date();
      const currentTotal = now.getFullYear() * 12 + now.getMonth();
      const startTotal = startYearNum * 12 + startMonthIdx;
      if (startTotal > currentTotal) {
        setError("Start date cannot be greater than the current month and year.");
        return;
      }

      if (!values.is_current) {
        const endMonthIdx = MONTH_INDEX_MAP[values.end_month.toLowerCase()];
        const endYearNum = Number(values.end_year);
        if (endMonthIdx !== undefined && endYearNum) {
          const endTotal = endYearNum * 12 + endMonthIdx;
          if (endTotal < startTotal) {
            setError("End date cannot be earlier than start date.");
            return;
          }
        }
      }
    }

    try {
      const payload = {
        degree: values.degree.trim(),
        field_study: values.field_study.trim(),
        institution: values.institution.trim(),
        start_month: values.start_month,
        start_year: values.start_year,
        end_month: values.is_current ? "" : values.end_month,
        end_year: values.is_current ? "" : values.end_year,
        is_current: Boolean(values.is_current),
        from_setup: true,
      };

      const response = initialValues
        ? await updateStudy({ id: initialValues.id, payload }).unwrap()
        : await addStudy(payload).unwrap();

      onSaved?.();

      if (initialValues) {
        toast.success(response?.message || "Education updated successfully.");
        setOpen(false);
        return;
      }

      setSavedCountInSession((prev) => prev + 1);
      reset(toFormValues());
      setError(null);
      setShowAddAnotherPrompt(true);
    } catch (err: unknown) {
      const typedErr = err as {
        data?: { message?: string; errors?: Record<string, string[]> };
      };
      const firstValidationError = typedErr?.data?.errors
        ? Object.values(typedErr.data.errors).flat().find(Boolean)
        : undefined;
      setError(
        firstValidationError ||
          typedErr?.data?.message ||
          "Failed to save education. Please try again.",
      );
    }
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      ariaLabel={
        showAddAnotherPrompt
          ? "Add another degree"
          : initialValues
            ? "Edit Education"
            : "Add Education"
      }
      className={
        showAddAnotherPrompt
          ? "max-w-[95vw] sm:max-w-md rounded-xl"
          : "sm:max-w-205 rounded-xl"
      }
    >
      {showAddAnotherPrompt ? (
        <div className="p-5 text-center sm:p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primaryColor/10 text-primaryColor">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-headerColor sm:text-xl">
            Education Saved!
          </h2>
          <p className="mt-1.5 text-sm text-descriptionColor">
            Would you like to add another degree?
          </p>
          <p className="mt-1 text-xs text-descriptionColor">
            {totalSavedDegrees}{" "}
            {totalSavedDegrees === 1 ? "degree" : "degrees"} added so far.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddAnotherPrompt(false)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primaryColor px-5 py-2 text-sm font-semibold text-primaryColor transition-colors hover:bg-primaryColor/10"
            >
              <Plus className="h-4 w-4" />
              Yes, Add Another
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-full bg-primaryColor px-6 py-2 text-sm font-semibold text-whiteColor transition-opacity hover:opacity-90"
            >
              No, I&apos;m Done
            </button>
          </div>
        </div>
      ) : (
        <div className="flex max-h-[85vh] flex-col">
        <div className="border-b border-borderColor bg-white px-4 py-4 pr-12 shadow-[0_2px_8px_rgba(0,0,0,0.06)] rounded-t-xl sm:px-5 md:py-5">
          <h2 className="text-lg font-semibold leading-[1.1] text-headerColor sm:text-[30px] md:text-[32px]">
            {initialValues ? "Edit Education" : "Add Education"}
          </h2>
          <p className="mt-1 text-xs text-descriptionColor sm:text-sm">
            {initialValues
              ? "Update your degree, field of study, institution, or dates below."
              : "Please select your degree completed or in-progress."}
          </p>
        </div>

        <form
          onChange={() => error && setError(null)}
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-headerColor">
                Degree Completed or In-Progress{" "}
                <span className="text-redColor">*</span>
              </label>
              <Controller
                name="degree"
                control={control}
                rules={{ required: "Degree is required." }}
                render={({ field }) => (
                  <CreatableSelectField
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value);
                      if (error) setError(null);
                    }}
                    options={STEP_FOUR_DEGREE_OPTIONS}
                    placeholder="Select degree"
                    allowCustomInput
                    error={Boolean(errors.degree)}
                  />
                )}
              />
              {errors.degree && (
                <p className="mt-1 text-xs text-redColor">
                  {errors.degree.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-headerColor">
                Field of Study <span className="text-redColor">*</span>
              </label>
              <Controller
                name="field_study"
                control={control}
                rules={{ required: "Field of study is required." }}
                render={({ field }) => (
                  <CreatableSelectField
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value);
                      if (error) setError(null);
                    }}
                    options={FIELD_OF_STUDY_OPTIONS}
                    placeholder="Select field of study"
                    allowCustomInput
                    error={Boolean(errors.field_study)}
                  />
                )}
              />
              {errors.field_study && (
                <p className="mt-1 text-xs text-redColor">
                  {errors.field_study.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-headerColor">
                Current/Last Institution{" "}
                <span className="text-redColor">*</span>
              </label>
              <Controller
                name="institution"
                control={control}
                rules={{ required: "Institution is required." }}
                render={({ field }) => (
                  <CreatableSelectField
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value);
                      if (error) setError(null);
                    }}
                    options={institutionOptions}
                    placeholder="Select institution"
                    allowCustomInput
                    error={Boolean(errors.institution)}
                  />
                )}
              />
              {errors.institution && (
                <p className="mt-1 text-xs text-redColor">
                  {errors.institution.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-headerColor">
                Start date <span className="text-redColor">*</span>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Controller
                    name="start_month"
                    control={control}
                    rules={{ required: "Start month is required." }}
                    render={({ field }) => (
                      <CreatableSelectField
                        value={field.value || undefined}
                        onChange={(value) => {
                          field.onChange(value);
                          if (error) setError(null);
                        }}
                        options={monthOptions}
                        placeholder="Month"
                        menuPlacement="top"
                        error={Boolean(errors.start_month)}
                      />
                    )}
                  />
                  {errors.start_month && (
                    <p className="mt-1 text-xs text-redColor">
                      {errors.start_month.message}
                    </p>
                  )}
                </div>
                <div>
                  <Controller
                    name="start_year"
                    control={control}
                    rules={{ required: "Start year is required." }}
                    render={({ field }) => (
                      <CreatableSelectField
                        value={field.value ? String(field.value) : undefined}
                        onChange={(value) => {
                          field.onChange(value);
                          if (error) setError(null);
                        }}
                        type="number"
                        options={yearOptions}
                        placeholder="Year"
                        menuPlacement="top"
                        error={Boolean(errors.start_year)}
                      />
                    )}
                  />
                  {errors.start_year && (
                    <p className="mt-1 text-xs text-redColor">
                      {errors.start_year.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-headerColor">
                End date <span className="text-redColor">*</span>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Controller
                    name="end_month"
                    control={control}
                    rules={{
                      required: isCurrent ? false : "End month is required.",
                    }}
                    render={({ field }) => (
                      <CreatableSelectField
                        value={field.value || undefined}
                        onChange={(value) => {
                          field.onChange(value);
                          if (error) setError(null);
                        }}
                        options={monthOptions}
                        placeholder="Month"
                        isDisabled={isCurrent}
                        menuPlacement="top"
                        error={Boolean(errors.end_month)}
                      />
                    )}
                  />
                  {errors.end_month && (
                    <p className="mt-1 text-xs text-redColor">
                      {errors.end_month.message}
                    </p>
                  )}
                </div>
                <div>
                  <Controller
                    name="end_year"
                    control={control}
                    rules={{
                      required: isCurrent ? false : "End year is required.",
                    }}
                    render={({ field }) => (
                      <CreatableSelectField
                        value={
                          isCurrent || !field.value
                            ? undefined
                            : String(field.value)
                        }
                        onChange={(value) => {
                          field.onChange(value);
                          if (error) setError(null);
                        }}
                        type="number"
                        options={yearOptions}
                        placeholder="Year"
                        isDisabled={isCurrent}
                        menuPlacement="top"
                        error={Boolean(errors.end_year)}
                      />
                    )}
                  />
                  {errors.end_year && (
                    <p className="mt-1 text-xs text-redColor">
                      {errors.end_year.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-base text-descriptionColor">
                <input
                  type="checkbox"
                  {...register("is_current")}
                  className="h-4 w-4"
                />
                I&apos;m currently studying here
              </label>
            </div>
          </div>

          <div className="border-t border-borderColor py-2 md:py-5">
            {error && (
              <p className="mb-3 text-center text-sm text-redColor">{error}</p>
            )}
            <div className="flex justify-center">
              <button
                disabled={isLoading || isUpdating}
                type="submit"
                className="min-w-28 cursor-pointer rounded-full bg-primaryColor px-8 py-2 text-base font-semibold text-whiteColor transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-bgColor disabled:text-grayColor1"
              >
                {isLoading || isUpdating
                  ? "Saving..."
                  : initialValues
                    ? "Update Education"
                    : "Add Education"}
              </button>
            </div>
          </div>
        </form>
        </div>
      )}
    </RootDialog>
  );
}

export default SetupEducationForm;

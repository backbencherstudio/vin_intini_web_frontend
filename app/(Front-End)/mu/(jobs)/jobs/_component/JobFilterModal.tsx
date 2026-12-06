"use client";

import ButtonReuseable from "@/components/reusable/CustomButton";
import SelecteInputField from "@/components/reusable/InputFiled/SelecteInputField";
import RootDialog from "@/components/reusable/RootDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetStateByCityQuery } from "@/feature/slice/jobs/jobSlice";
import { useGetAllStatesQuery } from "@/feature/slice/settingSlice";
import { categoryOptions } from "@/public/demoData/RealData";
import { skipToken } from "@reduxjs/toolkit/query";
import { X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import {
  EXPERIENCE_LEVEL_OPTIONS,
  FILTER_EMPLOYMENT_OFFERING_OPTIONS,
  FILTER_JOB_TYPE_OPTIONS,
  FILTER_SALARY_TYPE_OPTIONS,
  NETWORK_OPTIONS,
  WORKPLACE_TYPE_OPTIONS,
  normalizeFilterLevelToken,
} from "./jobdata";

interface JobFilterModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const parseCsvParam = (raw: string | null): string[] => {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

function JobFilterModal({ open, setOpen }: JobFilterModalProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([]);
  const [selectedExperienceLevels, setSelectedExperienceLevels] = useState<
    string[]
  >([]);
  const [selectedWorkplaceTypes, setSelectedWorkplaceTypes] = useState<
    string[]
  >([]);
  const [selectedSalaryTypes, setSelectedSalaryTypes] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedOffering, setSelectedOffering] = useState("");
  const [selectedStateId, setSelectedStateId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [salaryError, setSalaryError] = useState("");

  const { data: statesData, isLoading: isStateLoading } =
    useGetAllStatesQuery(undefined);

  const rawStates = useMemo(() => {
    const raw = statesData?.data ?? statesData;
    return Array.isArray(raw) ? raw : [];
  }, [statesData]);

  const stateOptions = useMemo(
    () =>
      rawStates.map((state: { id: string | number; name: string }) => ({
        value: String(state.id),
        label: state.name,
      })),
    [rawStates],
  );

  const selectedState = rawStates.find(
    (state: { id: string | number; code?: string }) =>
      String(state.id) === selectedStateId,
  );
  const selectedStateCode = selectedState?.code;

  const { data: citiesData, isLoading: isCitiesLoading } =
    useGetStateByCityQuery(selectedStateCode || skipToken);

  const cityOptions = useMemo(() => {
    const rawCities = citiesData?.data ?? citiesData ?? [];
    if (!Array.isArray(rawCities)) return [];

    return rawCities.map(
      (
        city:
          | string
          | { id?: string | number; name?: string; city?: string },
      ) => {
        if (typeof city === "string") {
          return { value: city, label: city };
        }

        return {
          value: String(city.id ?? city.name ?? city.city ?? ""),
          label: city.name || city.city || String(city.id ?? ""),
        };
      },
    );
  }, [citiesData]);

  // Synchronize draft modal state with URL params each time modal opens
  useEffect(() => {
    if (!open) return;

    const jobTypes = parseCsvParam(searchParams.get("employment_type")).filter(
      (t) => t.toLowerCase() !== "all",
    );
    const networks = parseCsvParam(searchParams.get("network_type"));
    const rawLevels = parseCsvParam(
      searchParams.get("level") ?? searchParams.get("experience_level"),
    ).map(normalizeFilterLevelToken);
    const workplaces = parseCsvParam(searchParams.get("work_mode"));
    const salaryTypes = parseCsvParam(searchParams.get("salary_type"));

    setSelectedJobTypes(jobTypes);
    setSelectedNetworks(networks);
    setSelectedExperienceLevels(Array.from(new Set(rawLevels)));
    setSelectedWorkplaceTypes(workplaces);
    setSelectedSalaryTypes(salaryTypes);
    setSelectedCategory(searchParams.get("category") || "");
    setSelectedOffering(searchParams.get("employment_offering") || "");
    setSelectedStateId(searchParams.get("state_id") || "");
    setSelectedCityId(searchParams.get("city_id") || "");
    setSalaryMin(searchParams.get("salary_min") || "");
    setSalaryMax(searchParams.get("salary_max") || "");
    setSalaryError("");
  }, [open, searchParams]);

  const toggleSelection = (
    value: string,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    if (list.includes(value)) {
      setList(list.filter((item) => item !== value));
    } else {
      setList([...list, value]);
    }
  };

  const activeDraftCount =
    selectedJobTypes.length +
    selectedNetworks.length +
    selectedExperienceLevels.length +
    selectedWorkplaceTypes.length +
    selectedSalaryTypes.length +
    (selectedCategory ? 1 : 0) +
    (selectedOffering ? 1 : 0) +
    (selectedStateId ? 1 : 0) +
    (selectedCityId ? 1 : 0) +
    (salaryMin.trim() || salaryMax.trim() ? 1 : 0);

  const handleApply = () => {
    const trimmedMin = salaryMin.trim();
    const trimmedMax = salaryMax.trim();
    const numMin = trimmedMin !== "" ? Number(trimmedMin) : undefined;
    const numMax = trimmedMax !== "" ? Number(trimmedMax) : undefined;

    if (
      (numMin !== undefined && (Number.isNaN(numMin) || numMin < 0)) ||
      (numMax !== undefined && (Number.isNaN(numMax) || numMax < 0))
    ) {
      setSalaryError("Salary bounds must be valid positive numbers.");
      return;
    }

    if (numMin !== undefined && numMax !== undefined && numMin > numMax) {
      setSalaryError("Minimum salary cannot exceed maximum salary.");
      return;
    }

    setSalaryError("");

    const nextParams = new URLSearchParams(searchParams.toString());
    // Clear stale pagination & legacy param keys on new filter application
    nextParams.delete("cursor");
    nextParams.delete("current_page");
    nextParams.delete("experience_level");

    if (selectedJobTypes.length > 0) {
      nextParams.set("employment_type", selectedJobTypes.join(","));
    } else {
      nextParams.delete("employment_type");
    }

    if (selectedNetworks.length > 0) {
      nextParams.set("network_type", selectedNetworks.join(","));
    } else {
      nextParams.delete("network_type");
    }

    if (selectedWorkplaceTypes.length > 0) {
      nextParams.set("work_mode", selectedWorkplaceTypes.join(","));
    } else {
      nextParams.delete("work_mode");
    }

    if (selectedExperienceLevels.length > 0) {
      nextParams.set("level", selectedExperienceLevels.join(","));
    } else {
      nextParams.delete("level");
    }

    if (selectedSalaryTypes.length > 0) {
      nextParams.set("salary_type", selectedSalaryTypes.join(","));
    } else {
      nextParams.delete("salary_type");
    }

    if (selectedCategory) {
      nextParams.set("category", selectedCategory);
    } else {
      nextParams.delete("category");
    }

    if (selectedOffering) {
      nextParams.set("employment_offering", selectedOffering);
    } else {
      nextParams.delete("employment_offering");
    }

    if (selectedStateId) {
      nextParams.set("state_id", selectedStateId);
    } else {
      nextParams.delete("state_id");
    }

    if (selectedCityId) {
      nextParams.set("city_id", selectedCityId);
    } else {
      nextParams.delete("city_id");
    }

    if (trimmedMin !== "") {
      nextParams.set("salary_min", trimmedMin);
    } else {
      nextParams.delete("salary_min");
    }

    if (trimmedMax !== "") {
      nextParams.set("salary_max", trimmedMax);
    } else {
      nextParams.delete("salary_max");
    }

    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    setOpen(false);
  };

  const handleReset = () => {
    setSelectedJobTypes([]);
    setSelectedNetworks([]);
    setSelectedExperienceLevels([]);
    setSelectedWorkplaceTypes([]);
    setSelectedSalaryTypes([]);
    setSelectedCategory("");
    setSelectedOffering("");
    setSelectedStateId("");
    setSelectedCityId("");
    setSalaryMin("");
    setSalaryMax("");
    setSalaryError("");

    const nextParams = new URLSearchParams(searchParams.toString());
    const filterKeys = [
      "employment_type",
      "network_type",
      "experience_level",
      "level",
      "work_mode",
      "salary_type",
      "salary_min",
      "salary_max",
      "category",
      "employment_offering",
      "state_id",
      "city_id",
      "cursor",
      "current_page",
    ];
    filterKeys.forEach((key) => nextParams.delete(key));

    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    setOpen(false);
  };

  return (
    <RootDialog
      open={open}
      setOpen={setOpen}
      hideCloseButton
      ariaLabel="Filter Jobs"
      ariaDescription="Filter jobs by location, network, category, job type, work mode, experience level, offering, and salary"
      className="max-w-lg! rounded-2xl! overflow-hidden p-0 flex flex-col max-h-[88vh]"
    >
      <div className="flex flex-col h-full max-h-[88vh] bg-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between w-full px-5 sm:px-6 py-4 border-b border-borderColor/60 bg-white shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-headerColor">
              Filter Jobs
            </h3>
            <p className="text-xs text-descriptionColor mt-0.5">
              Narrow down opportunities across Mind Unite.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close filter dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-descriptionColor hover:text-headerColor hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 px-5 sm:px-6 py-5 space-y-6 overflow-y-auto">
          {/* Section: Location */}
          <div>
            <h4 className="text-sm font-semibold text-headerColor mb-3">
              Location
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-descriptionColor block">
                  State
                </label>
                <SelecteInputField
                  value={selectedStateId}
                  onChange={(value) => {
                    setSelectedStateId(value);
                    setSelectedCityId("");
                  }}
                  options={stateOptions}
                  placeholder={
                    isStateLoading ? "Loading states..." : "All States"
                  }
                  clearLabel="All States"
                  disabled={isStateLoading}
                  className="h-11! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-descriptionColor block">
                  City
                </label>
                <SelecteInputField
                  key={`city-select-${selectedStateCode || "none"}`}
                  value={selectedCityId}
                  onChange={setSelectedCityId}
                  options={cityOptions}
                  placeholder={
                    !selectedStateId
                      ? "Select State first"
                      : isCitiesLoading
                        ? "Loading cities..."
                        : "All Cities"
                  }
                  clearLabel="All Cities"
                  disabled={!selectedStateId || isCitiesLoading}
                  className="h-11! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
                />
              </div>
            </div>
          </div>

          {/* Section: Network */}
          <div>
            <h4 className="text-sm font-semibold text-headerColor mb-3">
              Network
            </h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {NETWORK_OPTIONS.map((item) => {
                const isChecked = selectedNetworks.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 cursor-pointer text-sm text-descriptionColor hover:text-headerColor select-none transition-colors"
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() =>
                        toggleSelection(
                          item.value,
                          selectedNetworks,
                          setSelectedNetworks,
                        )
                      }
                      className="data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor data-[state=checked]:text-white rounded-sm w-4.5 h-4.5"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section: Category & Employment Offering */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-headerColor block">
                Category
              </label>
              <SelecteInputField
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={categoryOptions}
                placeholder="All Categories"
                clearLabel="All Categories"
                className="h-11! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-headerColor block">
                Employment Offering
              </label>
              <SelecteInputField
                value={selectedOffering}
                onChange={setSelectedOffering}
                options={FILTER_EMPLOYMENT_OFFERING_OPTIONS}
                placeholder="All Offerings"
                clearLabel="All Offerings"
                className="h-11! rounded-lg border-borderColor bg-white w-full text-sm font-normal text-headerColor"
              />
            </div>
          </div>

          {/* Section: Job Type */}
          <div>
            <h4 className="text-sm font-semibold text-headerColor mb-3">
              Job Type
            </h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {FILTER_JOB_TYPE_OPTIONS.map((item) => {
                const isChecked = selectedJobTypes.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 cursor-pointer text-sm text-descriptionColor hover:text-headerColor select-none transition-colors"
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() =>
                        toggleSelection(
                          item.value,
                          selectedJobTypes,
                          setSelectedJobTypes,
                        )
                      }
                      className="data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor data-[state=checked]:text-white rounded-sm w-4.5 h-4.5"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section: Work Mode */}
          <div>
            <h4 className="text-sm font-semibold text-headerColor mb-3">
              Work Mode
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
              {WORKPLACE_TYPE_OPTIONS.map((item) => {
                const isChecked = selectedWorkplaceTypes.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 cursor-pointer text-sm text-descriptionColor hover:text-headerColor select-none transition-colors"
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() =>
                        toggleSelection(
                          item.value,
                          selectedWorkplaceTypes,
                          setSelectedWorkplaceTypes,
                        )
                      }
                      className="data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor data-[state=checked]:text-white rounded-sm w-4.5 h-4.5"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section: Experience Level */}
          <div>
            <h4 className="text-sm font-semibold text-headerColor mb-3">
              Experience Level
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
              {EXPERIENCE_LEVEL_OPTIONS.map((item) => {
                const isChecked = selectedExperienceLevels.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className="flex items-start gap-2.5 cursor-pointer text-sm text-descriptionColor hover:text-headerColor select-none transition-colors leading-snug"
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() =>
                        toggleSelection(
                          item.value,
                          selectedExperienceLevels,
                          setSelectedExperienceLevels,
                        )
                      }
                      className="mt-0.5 data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor data-[state=checked]:text-white rounded-sm w-4.5 h-4.5 shrink-0"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section: Salary Type & Range */}
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-headerColor mb-3">
                Salary Type
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
                {FILTER_SALARY_TYPE_OPTIONS.map((item) => {
                  const isChecked = selectedSalaryTypes.includes(item.value);
                  return (
                    <label
                      key={item.value}
                      className="flex items-center gap-2.5 cursor-pointer text-sm text-descriptionColor hover:text-headerColor select-none transition-colors"
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() =>
                          toggleSelection(
                            item.value,
                            selectedSalaryTypes,
                            setSelectedSalaryTypes,
                          )
                        }
                        className="data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor data-[state=checked]:text-white rounded-sm w-4.5 h-4.5"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-headerColor mb-2.5">
                Salary Range (USD)
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-descriptionColor block">
                    Minimum
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={salaryMin}
                    onChange={(e) => {
                      setSalaryMin(e.target.value);
                      if (salaryError) setSalaryError("");
                    }}
                    placeholder="e.g., 50000"
                    className="w-full h-11 rounded-lg border border-borderColor bg-white px-3 text-sm text-headerColor focus:border-primaryColor focus:outline-none focus:ring-2 focus:ring-primaryColor/15"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-descriptionColor block">
                    Maximum
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={salaryMax}
                    onChange={(e) => {
                      setSalaryMax(e.target.value);
                      if (salaryError) setSalaryError("");
                    }}
                    placeholder="e.g., 150000"
                    className="w-full h-11 rounded-lg border border-borderColor bg-white px-3 text-sm text-headerColor focus:border-primaryColor focus:outline-none focus:ring-2 focus:ring-primaryColor/15"
                  />
                </div>
              </div>
              {salaryError && (
                <p className="mt-1.5 text-xs text-redColor">{salaryError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-borderColor/60 flex items-center justify-between bg-white">
          <ButtonReuseable
            type="button"
            onClick={handleReset}
            title="Reset to Default"
            className="bg-transparent! text-primaryColor! hover:underline shadow-none! px-2!"
          />

          <ButtonReuseable
            type="button"
            onClick={handleApply}
            title={
              activeDraftCount > 0 ? `Apply (${activeDraftCount})` : "Apply"
            }
            className="px-7! py-2.5! rounded-lg transition-colors cursor-pointer"
          />
        </div>
      </div>
    </RootDialog>
  );
}

export default JobFilterModal;

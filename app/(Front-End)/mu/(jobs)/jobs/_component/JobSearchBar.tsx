"use client";

import { useGetStateByCityQuery } from "@/feature/slice/jobs/jobSlice";
import { useGetAllStatesQuery } from "@/feature/slice/settingSlice";
import { skipToken } from "@reduxjs/toolkit/query";
import { X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { FiSearch, FiSliders } from "react-icons/fi";
import JobFilterModal from "./JobFilterModal";
import {
  FILTER_EMPLOYMENT_OFFERING_OPTIONS,
  FILTER_JOB_TYPE_OPTIONS,
  JOB_TYPE_OPTIONS,
  NETWORK_OPTIONS,
  WORKPLACE_TYPE_OPTIONS,
  normalizeFilterLevelToken,
} from "./jobdata";

interface JobSearchBarProps {
  activeFilter: string;
  searchParam: string;
  onFilterChange: (filter: string) => void;
  onSearchChange: (search: string) => void;
  onPreferencesClick?: () => void;
}

interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

const parseCsv = (raw: string | null): string[] =>
  (raw || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const JobSearchBar: React.FC<JobSearchBarProps> = ({
  activeFilter,
  searchParam,
  onFilterChange,
  onSearchChange,
  onPreferencesClick,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParam);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  useEffect(() => {
    setQuery(searchParam);
  }, [searchParam]);

  const activeStateId = searchParams.get("state_id") || "";
  const activeCityId = searchParams.get("city_id") || "";

  const { data: statesData } = useGetAllStatesQuery(undefined, {
    skip: !activeStateId,
  });

  const activeStateObj = useMemo(() => {
    const rawStates = statesData?.data ?? statesData;
    const list = Array.isArray(rawStates) ? rawStates : [];
    return list.find(
      (s: { id: string | number; name: string; code?: string }) =>
        String(s.id) === String(activeStateId),
    );
  }, [statesData, activeStateId]);

  const { data: citiesData } = useGetStateByCityQuery(
    activeCityId && activeStateObj?.code ? activeStateObj.code : skipToken,
  );

  const activeCityName = useMemo(() => {
    if (!activeCityId) return "";
    const rawCities = citiesData?.data ?? citiesData ?? [];
    if (!Array.isArray(rawCities)) return activeCityId;
    const match = rawCities.find(
      (c: { id?: string | number; name?: string; city?: string }) =>
        String(c?.id ?? c?.name ?? c) === String(activeCityId),
    );
    return match?.name || match?.city || activeCityId;
  }, [citiesData, activeCityId]);

  const replaceParams = (mutator: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("cursor");
    next.delete("current_page");
    mutator(next);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const removeCsvToken = (key: string, token: string, legacyKey?: string) => {
    replaceParams((next) => {
      const current = parseCsv(
        next.get(key) ?? (legacyKey ? next.get(legacyKey) : null),
      );
      if (legacyKey) next.delete(legacyKey);
      const updated = current.filter(
        (item) => item.toLowerCase() !== token.toLowerCase(),
      );
      if (updated.length > 0) {
        next.set(key, updated.join(","));
      } else {
        next.delete(key);
      }
    });
  };

  const activeChips: ActiveChip[] = useMemo(() => {
    const chips: ActiveChip[] = [];

    if (activeStateId) {
      chips.push({
        id: "state_id",
        label: `State: ${activeStateObj?.name || activeStateId}`,
        onRemove: () =>
          replaceParams((next) => {
            next.delete("state_id");
            next.delete("city_id");
          }),
      });
    }

    if (activeCityId) {
      chips.push({
        id: "city_id",
        label: `City: ${activeCityName}`,
        onRemove: () => replaceParams((next) => next.delete("city_id")),
      });
    }

    parseCsv(searchParams.get("network_type")).forEach((token) => {
      const label =
        NETWORK_OPTIONS.find((o) => o.value === token)?.label || token;
      chips.push({
        id: `network_${token}`,
        label: `Network: ${label}`,
        onRemove: () => removeCsvToken("network_type", token),
      });
    });

    const categoryVal = searchParams.get("category");
    if (categoryVal) {
      chips.push({
        id: "category",
        label: `Category: ${categoryVal}`,
        onRemove: () => replaceParams((next) => next.delete("category")),
      });
    }

    const offeringVal = searchParams.get("employment_offering");
    if (offeringVal) {
      const label =
        FILTER_EMPLOYMENT_OFFERING_OPTIONS.find((o) => o.value === offeringVal)
          ?.label || offeringVal;
      chips.push({
        id: "employment_offering",
        label: `Offering: ${label}`,
        onRemove: () =>
          replaceParams((next) => next.delete("employment_offering")),
      });
    }

    parseCsv(searchParams.get("employment_type"))
      .filter((t) => t.toLowerCase() !== "all")
      .forEach((token) => {
        const label =
          FILTER_JOB_TYPE_OPTIONS.find((o) => o.value === token)?.label || token;
        chips.push({
          id: `employment_type_${token}`,
          label: `Type: ${label}`,
          onRemove: () => removeCsvToken("employment_type", token),
        });
      });

    parseCsv(searchParams.get("work_mode")).forEach((token) => {
      const label =
        WORKPLACE_TYPE_OPTIONS.find((o) => o.value === token)?.label || token;
      chips.push({
        id: `work_mode_${token}`,
        label: `Work Mode: ${label}`,
        onRemove: () => removeCsvToken("work_mode", token),
      });
    });

    const levelTokens = parseCsv(
      searchParams.get("level") ?? searchParams.get("experience_level"),
    );
    levelTokens.forEach((token) => {
      const displayLabel = normalizeFilterLevelToken(token);
      chips.push({
        id: `level_${token}`,
        label: `Level: ${displayLabel}`,
        onRemove: () =>
          replaceParams((next) => {
            const existing = parseCsv(
              next.get("level") ?? next.get("experience_level"),
            ).map(normalizeFilterLevelToken);
            next.delete("experience_level");
            const remaining = existing.filter(
              (item) => item.toLowerCase() !== displayLabel.toLowerCase(),
            );
            if (remaining.length > 0) {
              next.set("level", Array.from(new Set(remaining)).join(","));
            } else {
              next.delete("level");
            }
          }),
      });
    });

    parseCsv(searchParams.get("salary_type")).forEach((token) => {
      chips.push({
        id: `salary_type_${token}`,
        label: `Pay: ${token}`,
        onRemove: () => removeCsvToken("salary_type", token),
      });
    });

    const minSal = searchParams.get("salary_min");
    const maxSal = searchParams.get("salary_max");
    if (minSal || maxSal) {
      const rangeText =
        minSal && maxSal
          ? `$${Number(minSal).toLocaleString()} - $${Number(maxSal).toLocaleString()}`
          : minSal
            ? `From $${Number(minSal).toLocaleString()}`
            : `Up to $${Number(maxSal).toLocaleString()}`;
      chips.push({
        id: "salary_range",
        label: `Salary: ${rangeText}`,
        onRemove: () =>
          replaceParams((next) => {
            next.delete("salary_min");
            next.delete("salary_max");
          }),
      });
    }

    return chips;
  }, [searchParams, activeStateId, activeCityId, activeStateObj, activeCityName]);

  const activeModalCount = activeChips.filter(
    (chip) => !chip.id.startsWith("employment_type_"),
  ).length;

  const employmentTypeTokens = parseCsv(activeFilter).filter(
    (t) => t.toLowerCase() !== "all",
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchChange(query.trim());
  };

  const handleClearSearch = () => {
    setQuery("");
    if (searchParam) {
      onSearchChange("");
    }
  };

  const handleClearAllFilters = () => {
    replaceParams((next) => {
      [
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
      ].forEach((k) => next.delete(k));
    });
  };

  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSubmit} className="relative w-full sm:flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-grayColor1 text-lg" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Job.."
            className="w-full rounded-full border border-borderColor bg-white py-2.5 pl-10 pr-9 text-sm transition focus:border-primaryColor focus:outline-none focus:ring-2 focus:ring-primaryColor/10"
          />
          {query && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-grayColor1 hover:text-headerColor cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
        <button
          onClick={handleSubmit}
          className="w-full cursor-pointer rounded-full bg-primaryColor px-7 py-2.5 text-sm font-medium text-white transition hover:bg-primaryColor/90 sm:w-auto"
        >
          Search
        </button>
        <button
          type="button"
          onClick={() => setIsFilterModalOpen(true)}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm transition sm:w-auto ${
            activeModalCount > 0
              ? "border-primaryColor bg-primaryColor/5 text-primaryColor font-medium"
              : "border-borderColor bg-white text-descriptionColor hover:border-primaryColor/30 hover:bg-primaryColor/5"
          }`}
        >
          <span>Filter</span>
          {activeModalCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primaryColor text-white text-[11px] font-semibold leading-none">
              {activeModalCount}
            </span>
          )}
          <FiSliders className="text-sm" />
        </button>
        {onPreferencesClick && (
          <button
            type="button"
            onClick={onPreferencesClick}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-borderColor bg-white px-5 py-2.5 text-sm text-descriptionColor transition hover:border-primaryColor/30 hover:bg-primaryColor/5 hover:text-primaryColor sm:w-auto"
          >
            <span>Preferences</span>
            <FiSliders className="text-sm text-primaryColor" />
          </button>
        )}
      </div>

      <JobFilterModal
        open={isFilterModalOpen}
        setOpen={setIsFilterModalOpen}
      />

      {/* Quick Filter Tabs */}
      <div className="mt-5 flex items-center gap-2.5 overflow-x-auto pb-3 scrollbar-hide">
        {JOB_TYPE_OPTIONS.map((filter) => {
          const isActive =
            filter.value === "all"
              ? employmentTypeTokens.length === 0
              : employmentTypeTokens.length === 1 &&
                employmentTypeTokens[0].toLowerCase() ===
                  filter.value.toLowerCase();
          return (
            <button
              key={filter.value}
              onClick={() => onFilterChange(filter.value)}
              className={`cursor-pointer whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-primaryColor text-white"
                  : "border border-borderColor bg-white text-descriptionColor hover:border-primaryColor/30 hover:bg-primaryColor/5"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Chips Bar */}
      {activeChips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 pt-1">
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-primaryColor/25 bg-primaryColor/8 px-3 py-1 text-xs font-medium text-headerColor"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label}`}
                className="rounded-full p-0.5 text-descriptionColor hover:bg-primaryColor/15 hover:text-headerColor transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="text-xs font-semibold text-primaryColor hover:underline px-2 py-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};

"use client";

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FilterIcon, SearchIcon } from "@/public/svgIcons/Icons";
import { ChevronDown } from "lucide-react";
import { useState, useEffect, useRef } from "react";

type PropType = {
    title: string;
    description?: string;
    selectedDegree?: string;
    setSelectedDegree?: (value: string) => void;
    filterData?: {
        key: string;
        label: string;
    }[];
    onSearch?: (query: string) => void;
    searchPlaceHolder?: string;
    /** Label in front of the filter dropdown. */
    filterLabel?: string;
    filterPlaceholder?: string;
    /** With these, the filter lets the user tick several options instead of one. */
    selectedValues?: string[];
    onSelectedValuesChange?: (values: string[]) => void;
};

export default function AcademiHeader({
    selectedDegree,
    setSelectedDegree,
    filterData,
    title,
    description,
    onSearch,
    searchPlaceHolder = "Search...",
    filterLabel = "Degree Filter",
    filterPlaceholder = "Select a degree",
    selectedValues,
    onSelectedValuesChange,
}: PropType) {
    const [searchQuery, setSearchQuery] = useState<string>("");
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!onSearch) return;
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        debounceTimeout.current = setTimeout(() => {
            onSearch(searchQuery);
        }, 500);
        return () => {
            if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        };
    }, [searchQuery, onSearch]);

    return (
        <div className="space-y-4 md:space-y-6">
            {/* Title */}
            <div className="space-y-1 md:space-y-2">
                <h1 className="text-headerColor text-xl sm:text-2xl md:text-[32px] font-semibold leading-[130%]">
                    {title}
                </h1>
                {description && (
                    <p className="text-descriptionColor text-sm sm:text-base font-normal leading-[150%] tracking-[0.08px]">
                        {description}
                    </p>
                )}
            </div>

            {/* Controls */}
            {(filterData || onSearch) && (
                <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 md:justify-between">
                    {/* Filter */}
                    {filterData && (
                        <div className="px-2 py-1 flex sm:grid sm:grid-cols-[auto_1fr] gap-2 md:gap-3 items-center justify-between bg-sectionColor w-full sm:w-fit rounded-lg">
                            <h2 className="text-descriptionColor text-sm md:text-base font-normal leading-[150%] tracking-[0.08px] whitespace-nowrap">
                                {filterLabel}
                            </h2>
                            {onSelectedValuesChange ? (
                                <MultiSelectFilter
                                    options={filterData}
                                    selected={selectedValues ?? []}
                                    onChange={onSelectedValuesChange}
                                    label={filterLabel}
                                />
                            ) : (
                            <Select
                                value={selectedDegree}
                                onValueChange={setSelectedDegree}
                            >
                                <SelectTrigger className="bg-white w-full sm:w-auto min-w-36 grid grid-cols-[auto_1fr_auto] focus-visible:border-grayColor2 focus-visible:ring-0">
                                    <FilterIcon className="w-4 h-4 md:w-5 md:h-5" />
                                    <SelectValue placeholder={filterPlaceholder} />
                                </SelectTrigger>
                                <SelectContent className="z-99">
                                    <SelectGroup>
                                        <SelectItem value="all">All</SelectItem>
                                        {filterData.map((item) => (
                                            <SelectItem key={item.key} value={item.key}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                            )}
                        </div>
                    )}

                    {/* Search */}
                    {onSearch && (
                        <div className="w-full flex justify-end gap-2 md:gap-3">
                            <div className="flex-1 sm:max-w-80 flex items-center gap-2 px-3 py-2 border border-liteDescriptionColor rounded-full">
                                <SearchIcon className="w-4 h-4 md:w-5 md:h-5" />
                                <input
                                    type="text"
                                    id="search"
                                    placeholder={searchPlaceHolder}
                                    className="w-full outline-none text-sm md:text-base"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/**
 * A dropdown of checkboxes: the user can pick several options, and "All" clears them.
 * Stays open while ticking, so several options can be chosen in one go.
 */
function MultiSelectFilter({
    options,
    selected,
    onChange,
    label,
}: {
    options: { key: string; label: string }[];
    selected: string[];
    onChange: (values: string[]) => void;
    label: string;
}) {
    const chosen = options.filter((option) => selected.includes(option.key));
    const summary =
        chosen.length === 0
            ? "All"
            : chosen.length === 1
              ? chosen[0].label
              : `${chosen.length} selected`;

    const toggle = (key: string) => {
        onChange(
            selected.includes(key)
                ? selected.filter((value) => value !== key)
                : [...selected, key],
        );
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={`${label}: ${summary}`}
                    className="h-9 bg-white w-full sm:w-auto min-w-36 sm:max-w-64 grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-md border border-input px-3 text-sm shadow-xs outline-none focus-visible:border-grayColor2"
                >
                    <FilterIcon className="w-4 h-4 md:w-5 md:h-5" />
                    <span className="truncate text-left">{summary}</span>
                    <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-50" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] min-w-64 max-w-[calc(100vw-2rem)] p-1"
            >
                <div role="group" aria-label={label} className="max-h-72 overflow-y-auto">
                    <button
                        type="button"
                        onClick={() => onChange([])}
                        className={`flex w-full items-center gap-2.5 rounded-sm px-2 py-2 text-left text-sm hover:bg-accent ${
                            chosen.length === 0 ? "font-semibold text-primaryColor" : ""
                        }`}
                    >
                        All
                    </button>
                    {options.map((option) => {
                        const id = `filter-option-${option.key}`;
                        return (
                            <label
                                key={option.key}
                                htmlFor={id}
                                className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2 py-2 text-sm hover:bg-accent"
                            >
                                <Checkbox
                                    id={id}
                                    checked={selected.includes(option.key)}
                                    onCheckedChange={() => toggle(option.key)}
                                    className="data-[state=checked]:bg-primaryColor data-[state=checked]:border-primaryColor"
                                />
                                <span className="leading-snug">{option.label}</span>
                            </label>
                        );
                    })}
                </div>
                {chosen.length > 0 && (
                    <div className="mt-1 flex items-center justify-between border-t px-2 pt-2 pb-1 text-xs">
                        <span className="text-descriptionColor">{chosen.length} selected</span>
                        <button
                            type="button"
                            onClick={() => onChange([])}
                            className="font-medium text-primaryColor hover:underline"
                        >
                            Clear
                        </button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}

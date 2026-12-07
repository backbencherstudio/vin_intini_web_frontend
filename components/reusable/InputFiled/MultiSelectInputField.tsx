"use client";

import { cn } from "@/lib/utils";
import { Check, ChevronDown, Search, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectInputFieldProps {
  id?: string;
  value?: string[];
  onChange: (values: string[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  disabled?: boolean;
  showChips?: boolean;
}

export default function MultiSelectInputField({
  id,
  value = [],
  onChange,
  options = [],
  placeholder = "Select all that apply",
  searchPlaceholder = "Search focus areas...",
  className = "",
  disabled = false,
  showChips = true,
}: MultiSelectInputFieldProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const selectedSet = useMemo(() => new Set(value), [value]);

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        opt.value.toLowerCase().includes(query),
    );
  }, [options, search]);

  const toggleOption = (optionValue: string) => {
    if (selectedSet.has(optionValue)) {
      onChange(value.filter((item) => item !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const triggerLabel = useMemo(() => {
    if (value.length === 0) return placeholder;
    if (value.length === 1) {
      return (
        options.find((opt) => opt.value === value[0])?.label || value[0]
      );
    }
    return `${value.length} focus areas selected`;
  }, [value, options, placeholder]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-borderColor bg-white px-3.5 text-left text-sm text-headerColor transition-colors hover:border-primaryColor/60 focus:border-primaryColor focus:outline-hidden cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        <span
          className={cn(
            "truncate",
            value.length === 0
              ? "text-descriptionColor/70 font-normal"
              : "text-headerColor font-medium",
          )}
        >
          {triggerLabel}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {value.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selected focus areas"
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange([]);
                }
              }}
              className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-400 transition-transform duration-150",
              open && "rotate-180",
            )}
          />
        </div>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border border-borderColor bg-white shadow-lg overflow-hidden">
          <div className="border-b border-borderColor/70 p-2 bg-slate-50/70">
            <div className="flex items-center gap-2 rounded-lg border border-borderColor bg-white px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-xs sm:text-sm text-headerColor outline-none placeholder:text-slate-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            role="listbox"
            aria-multiselectable="true"
            className="max-h-60 overflow-y-auto p-1.5 space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <p className="py-4 text-center text-xs text-descriptionColor">
                No matching focus areas found.
              </p>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = selectedSet.has(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleOption(option.value)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer",
                      isSelected
                        ? "bg-primaryColor/10 text-primaryColor font-medium"
                        : "text-headerColor hover:bg-slate-50",
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                        isSelected
                          ? "border-primaryColor bg-primaryColor text-white"
                          : "border-slate-300 bg-white",
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {value.length > 0 && (
            <div className="flex items-center justify-between border-t border-borderColor/70 bg-slate-50/70 px-3 py-2 text-xs">
              <span className="font-medium text-descriptionColor">
                {value.length} selected
              </span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="font-semibold text-primaryColor hover:underline cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}

      {showChips && value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((item) => {
            const label =
              options.find((opt) => opt.value === item)?.label || item;
            return (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-full border border-primaryColor/30 bg-[#E6F8F6] px-2.5 py-0.5 text-[11px] font-medium text-primaryColor"
              >
                <span>{label}</span>
                {!disabled && (
                  <button
                    type="button"
                    aria-label={`Remove ${label}`}
                    onClick={() =>
                      onChange(value.filter((existing) => existing !== item))
                    }
                    className="rounded-full p-0.5 hover:bg-primaryColor/15 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

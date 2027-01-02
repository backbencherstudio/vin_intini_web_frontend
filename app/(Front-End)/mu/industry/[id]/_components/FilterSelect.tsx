"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, ChevronDown } from "lucide-react";

export type FilterOption = { value: string; label: string };

/**
 * A filter dropdown. A non-modal menu instead of <Select>: Radix Select locks page
 * scrolling while it is open, this one lets the page scroll (same as the pager).
 */
export default function FilterSelect({
  label,
  value,
  options,
  onChange,
  disabledHint,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  /** Shown as the tooltip while the filter cannot be used yet. */
  disabledHint?: string;
}) {
  const selected = options.find((o) => o.value === value);
  const disabled = Boolean(disabledHint) || options.length === 0;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={label}
        disabled={disabled}
        title={disabled ? disabledHint : selected?.label}
        className={`flex h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border bg-white px-3 text-left text-sm shadow-xs outline-none focus-visible:border-[#A5A5AB] disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-grayColor1 ${
          selected
            ? "border-primaryColor text-primaryColor"
            : "border-input text-headerColor"
        }`}
      >
        <span className="truncate">{selected?.label || label}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      {/* At least as wide as its button, wider for long section names. */}
      <DropdownMenuContent
        align="start"
        className="max-h-72 min-w-(--radix-dropdown-menu-trigger-width) max-w-96 overflow-y-auto"
      >
        {[{ value: "", label }, ...options].map((option) => (
          <DropdownMenuItem
            key={option.value || "all"}
            onSelect={() => onChange(option.value)}
            className="cursor-pointer justify-between gap-3"
          >
            <span className="truncate">{option.label}</span>
            {option.value === value && (
              <Check className="size-4 shrink-0 text-primaryColor" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

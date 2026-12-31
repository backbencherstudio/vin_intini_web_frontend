"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Check, ChevronDown } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

export type Option = { value: string; label: string; icon?: React.ReactNode };

export type CategoryGroup = {
  group: string;
  options: Option[];
};

export type SelectItemOption = Option | CategoryGroup;

interface SelecteInputFieldProps {
  value?: string;
  onChange?: (value: string) => void;
  onValueChange?: (value: string) => void;
  options?: SelectItemOption[];
  groups?: CategoryGroup[];
  placeholder?: string;
  clearLabel?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
  error?: string | boolean;
  /**
   * Radix Select locks page scrolling while it is open. Pass false for filters
   * on a page (not inside a dialog) so the page can still scroll; inside a
   * dialog keep the default, or the open list cannot scroll with the wheel.
   */
  lockScroll?: boolean;
}

export default function SelecteInputField({
  value,
  onChange,
  onValueChange,
  options = [],
  groups,
  placeholder = "Select",
  clearLabel,
  className = "",
  id,
  disabled = false,
  error,
  lockScroll = true,
}: SelecteInputFieldProps) {
  const handleChange = onChange ?? onValueChange;

  const isGroupItem = (item: SelectItemOption): item is CategoryGroup =>
    "group" in item && Array.isArray((item as CategoryGroup).options);

  const isGrouped =
    Boolean(groups && groups.length > 0) ||
    Boolean(options && options.some(isGroupItem));

  const activeItems: SelectItemOption[] =
    groups || (isGrouped ? options : []);

  // Custom grouped accordion select state
  const [isOpen, setIsOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (isGrouped) {
    // Find selected label across standalone options and groups
    let selectedLabel = "";
    for (const item of activeItems) {
      if (isGroupItem(item)) {
        const match = item.options.find(
          (opt) => String(opt.value) === String(value),
        );
        if (match) {
          selectedLabel = match.label;
          break;
        }
      } else if (String(item.value) === String(value)) {
        selectedLabel = item.label;
        break;
      }
    }
    if (!selectedLabel && value) {
      selectedLabel = String(value);
    }

    const toggleGroup = (groupName: string) => {
      setOpenGroups((prev) => ({
        ...prev,
        [groupName]: prev[groupName] !== undefined ? !prev[groupName] : false,
      }));
    };

    return (
      <div className="relative w-full" ref={containerRef}>
        {/* Trigger */}
        <div
          id={id}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 text-sm cursor-pointer select-none transition-all",
            className,
            Boolean(error)
              ? "border-red-500! ring-1 ring-red-500/20!"
              : "border-borderColor hover:border-borderColor",
            disabled
              ? "bg-bgColor text-descriptionColor cursor-not-allowed"
              : "",
            isOpen && (Boolean(error) ? "ring-2 ring-red-500/30" : "border-gray-400 ring-1 ring-gray-400/20"),
          )}
        >
          <span
            className={cn(
              "truncate text-left",
              !selectedLabel ? "text-descriptionColor/80" : "text-headerColor font-normal",
            )}
          >
            {selectedLabel || placeholder}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-descriptionColor transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </div>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute left-0 top-full mt-1 w-full bg-white border border-borderColor rounded-lg shadow-lg z-50 max-h-72 overflow-y-auto">
            {clearLabel && (
              <div
                onClick={() => {
                  handleChange?.("");
                  setIsOpen(false);
                }}
                className={cn(
                  "px-3.5 py-2.5 text-sm font-medium text-descriptionColor cursor-pointer select-none transition-colors border-b border-gray-100 hover:bg-gray-50",
                  !value && "bg-[#EEF2F6] text-headerColor",
                )}
              >
                {clearLabel}
              </div>
            )}
            {activeItems.map((item) => {
              if (!isGroupItem(item)) {
                const isSelected = String(value) === String(item.value);
                return (
                  <div
                    key={item.value}
                    onClick={() => {
                      handleChange?.(item.value);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "px-3.5 py-2.5 text-sm font-medium text-headerColor cursor-pointer select-none transition-colors border-b border-gray-100 hover:bg-gray-50",
                      isSelected && "bg-[#EEF2F6]",
                    )}
                  >
                    {item.label}
                  </div>
                );
              }

              const group = item;
              const isGroupOpen = openGroups[group.group] !== false; // default open
              return (
                <div
                  key={group.group}
                  className=" border-gray-100 last:border-b"
                >
                  {/* Group Header */}
                  <div
                    onClick={() => toggleGroup(group.group)}
                    className="flex items-center justify-between px-3.5 py-2.5 text-sm font-medium text-headerColor bg-white hover:bg-gray-50/80 cursor-pointer select-none transition-colors border-b border-gray-100"
                  >
                    <span>{group.group}</span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-gray-600 transition-transform duration-200",
                        isGroupOpen ? "rotate-0" : "-rotate-90",
                      )}
                    />
                  </div>

                  {/* Group Sub-Items */}
                  {isGroupOpen && (
                    <div className="bg-white">
                      {group.options.map((opt) => {
                        const isSelected = String(value) === String(opt.value);
                        return (
                          <div
                            key={opt.value}
                            onClick={() => {
                              handleChange?.(opt.value);
                              setIsOpen(false);
                            }}
                            className={cn(
                              "px-5 py-2.5 text-sm text-headerColor cursor-pointer transition-colors  border-gray-100 last:border-b hover:bg-gray-50",
                              isSelected && "bg-[#EEF2F6] font-medium",
                            )}
                          >
                            {opt.label}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Standard flat select using Radix UI
  const flatOptions = (options as Option[]).filter(
    (opt) => opt.value !== undefined && String(opt.value) !== "",
  );
  const CLEAR_SENTINEL = "__ALL__";
  const selectValue = clearLabel
    ? value
      ? String(value)
      : CLEAR_SENTINEL
    : value
      ? String(value)
      : undefined;

  if (!lockScroll) {
    const selected = flatOptions.find((opt) => String(opt.value) === String(value));
    const label = selected?.label ?? (clearLabel && !value ? clearLabel : "");
    const pick = (next: string) => handleChange?.(next);
    const menuItems = [
      ...(clearLabel ? [{ value: "", label: clearLabel, icon: undefined }] : []),
      ...flatOptions,
    ];
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          id={id}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-md border border-borderColor bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs outline-none disabled:cursor-not-allowed disabled:opacity-50",
            className,
            Boolean(error) && "border-red-500!",
          )}
        >
          <span className={cn("truncate", !label && "text-muted-foreground")}>
            {label || placeholder}
          </span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="max-h-80 min-w-(--radix-dropdown-menu-trigger-width)"
        >
          {menuItems.map((opt) => {
            const isSelected = String(opt.value) === String(value ?? "");
            return (
              <DropdownMenuItem
                key={opt.value || "__all__"}
                onSelect={() => pick(String(opt.value))}
                className="cursor-pointer justify-between gap-3"
              >
                <span className="flex items-center gap-1.5">
                  {opt.icon && <span>{opt.icon}</span>}
                  {opt.label}
                </span>
                {isSelected && <Check className="size-4" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Select
      value={selectValue}
      onValueChange={(nextVal) =>
        handleChange?.(nextVal === CLEAR_SENTINEL ? "" : nextVal)
      }
    >
      <SelectTrigger
        id={id}
        className={cn(
          "cursor-pointer w-full min-w-0 overflow-hidden border-borderColor",
          className,
          Boolean(error) && "border-red-500! focus-visible:ring-red-500/20!",
        )}
        disabled={disabled}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {clearLabel && (
          <SelectItem value={CLEAR_SENTINEL} className="cursor-pointer">
            {clearLabel}
          </SelectItem>
        )}
        {flatOptions.map((opt) => (
          <SelectItem
            key={opt.value}
            value={String(opt.value)}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            {opt.icon && <span className="">{opt.icon}</span>} {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

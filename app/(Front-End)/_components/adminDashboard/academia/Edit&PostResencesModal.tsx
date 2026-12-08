"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import CustomInput from "@/components/reusable/dashboard/CustomInput";
import CustomSelect from "@/components/reusable/dashboard/CustomSelect";
import { useGetAllStateQuery } from "@/feature/slice/admin/academia/UniversitySlice";
import {
  useCreateResedencyMutation,
  useEditResedencyMutation,
} from "@/feature/slice/admin/academia/ResedencesSlice";
import toast from "react-hot-toast";

export const MEDICAL_PROGRAM_CATEGORY_OPTIONS = [
  "MD-PhD",
  "MD",
  "DO",
  "Residency",
] as const;

export function normalizeResidencyDegrees(
  rawDegrees?: string[] | string | null,
): string[] {
  const list = Array.isArray(rawDegrees)
    ? rawDegrees
    : typeof rawDegrees === "string"
      ? rawDegrees.split(",")
      : [];

  const canonicalMap = new Map<string, string>(
    MEDICAL_PROGRAM_CATEGORY_OPTIONS.map((item) => [item.toLowerCase(), item]),
  );

  const result: string[] = [];
  for (const rawItem of list) {
    if (typeof rawItem !== "string") continue;
    let trimmed = rawItem.trim();
    if (!trimmed) continue;
    if (trimmed.toLowerCase() === "md-do" || trimmed.toLowerCase() === "residencies") {
      trimmed = "Residency";
    }
    const matched = canonicalMap.get(trimmed.toLowerCase());
    if (matched && !result.includes(matched)) {
      result.push(matched);
    }
  }
  return result;
}

interface MedicalResidencyFormProps {
  onClose?: () => void;
  mode?: "add" | "edit";
  initialData?: {
    id?: number;
    programName?: string;
    state?: string;
    city?: string;
    latitude?: string;
    longitude?: string;
    degrees?: string[] | string;
    phoneNumber?: string;
    website?: string;
  };
}

const defaultFormData = {
  programName: "",
  state: "",
  city: "",
  latitude: "",
  longitude: "",
  degrees: [] as string[],
  phoneNumber: "",
  website: "",
};

export default function MedicalResidencyForm({
  onClose,
  mode = "add",
  initialData,
}: MedicalResidencyFormProps) {
  const [formData, setFormData] = useState(defaultFormData);

  const { data: states } = useGetAllStateQuery({});

  const [createResedency, { isLoading: isCreating }] =
    useCreateResedencyMutation();

  const [editResedency, { isLoading: isEditing }] = useEditResedencyMutation();

  const isLoading = isCreating || isEditing;

  const stateOptions =
    states?.data?.map((state) => ({
      label: state.name,
      value: String(state.id),
    })) || [];

  const updateField = (
    field: Exclude<keyof typeof formData, "degrees">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleDegree = (category: string) => {
    setFormData((prev) => {
      const exists = prev.degrees.includes(category);
      return {
        ...prev,
        degrees: exists
          ? prev.degrees.filter((item) => item !== category)
          : [...prev.degrees, category],
      };
    });
  };

  useEffect(() => {
    if (mode === "edit" && initialData) {
      setFormData({
        programName: initialData.programName || "",
        state: "",
        city: initialData.city || "",
        latitude: initialData.latitude || "",
        longitude: initialData.longitude || "",
        degrees: normalizeResidencyDegrees(initialData.degrees),
        phoneNumber: initialData.phoneNumber || "",
        website: initialData.website || "",
      });
    } else if (mode === "add") {
      setFormData(defaultFormData);
    }
  }, [mode, initialData]);

  useEffect(() => {
    if (!initialData?.state || !states?.data || mode !== "edit") return;

    const selectedState = states.data.find(
      (state) => state.name === initialData.state,
    );

    if (selectedState) {
      updateField("state", String(selectedState.id));
    }
  }, [mode, initialData?.state, states?.data]);

  const handleSave = async () => {
    if (!formData.programName.trim()) {
      toast.error("Please enter the program name.");
      return;
    }

    if (!formData.state) {
      toast.error("Please select a state.");
      return;
    }

    if (formData.degrees.length === 0) {
      toast.error("Please select at least one category (MD-PhD, MD, DO, or Residency).");
      return;
    }

    const latTrimmed = String(formData.latitude ?? "").trim();
    const lngTrimmed = String(formData.longitude ?? "").trim();

    if ((latTrimmed && !lngTrimmed) || (!latTrimmed && lngTrimmed)) {
      toast.error(
        "Please provide both latitude and longitude, or leave both empty.",
      );
      return;
    }

    if (latTrimmed && lngTrimmed) {
      const latNum = Number(latTrimmed);
      const lngNum = Number(lngTrimmed);
      if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
        toast.error("Latitude must be a valid number between -90 and 90.");
        return;
      }
      if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        toast.error("Longitude must be a valid number between -180 and 180.");
        return;
      }
    }

    const payload = {
      program_name: formData.programName.trim(),
      state_id: Number(formData.state),
      location: formData.city.trim() || null,
      latitude: latTrimmed ? Number(latTrimmed) : null,
      longitude: lngTrimmed ? Number(lngTrimmed) : null,
      degree_types: formData.degrees,
      phone: formData.phoneNumber.trim() || null,
      website: formData.website.trim() || null,
    };

    try {
      if (mode === "add") {
        const response = await createResedency(payload).unwrap();

        toast.success(
          response?.message || "Medical Program / Residency created successfully",
        );
      } else {
        const response = await editResedency({
          id: initialData?.id,
          ...payload,
        }).unwrap();

        toast.success(
          response?.message || "Medical Program / Residency updated successfully",
        );
      }

      onClose?.();
    } catch (error: any) {
      const firstValidationError = error?.data?.errors
        ? Object.values(error.data.errors).flat()[0]
        : null;
      toast.error(
        (typeof firstValidationError === "string" && firstValidationError) ||
          error?.data?.message ||
          "Something went wrong",
      );
    }
  };

  return (
    <div className="p-4">
      <div className="space-y-5">
        <CustomInput
          label="Program Name"
          required
          placeholder="Enter Program Name"
          value={formData.programName}
          onChange={(e) => updateField("programName", e.target.value)}
        />

        <div className="grid grid-cols-2 gap-4">
          <CustomSelect
            label="State"
            required
            placeholder="Select State"
            value={formData.state}
            onChange={(value) => updateField("state", value as string)}
            options={stateOptions}
          />

          <CustomInput
            label="City/Location"
            placeholder="Enter City/Location"
            value={formData.city}
            onChange={(e) => updateField("city", e.target.value)}
          />
        </div>

        <div className="bg-[#D3F4EF] rounded-xl p-4">
          <p className="text-grayColor1 font-semibold text-base mb-4">
            Map Coordinates
          </p>

          <div className="grid grid-cols-2 gap-4">
            <CustomInput
              label="Latitude"
              placeholder="Latitude (e.g. 33.50)"
              value={formData.latitude}
              onChange={(e) => updateField("latitude", e.target.value)}
            />

            <CustomInput
              label="Longitude"
              placeholder="Longitude (e.g. -86.80)"
              value={formData.longitude}
              onChange={(e) => updateField("longitude", e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-gray-700">
              Degree / Program Categories{" "}
              <span className="text-red-500">*</span>
            </label>
            <span className="text-xs text-gray-500">
              {formData.degrees.length} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 p-3 bg-white">
            {MEDICAL_PROGRAM_CATEGORY_OPTIONS.map((category) => {
              const selected = formData.degrees.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleDegree(category)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm border transition-colors cursor-pointer ${
                    selected
                      ? "bg-primaryColor text-white border-primaryColor font-medium"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{category}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-gray-500">
            Select MD or DO for medical school programs, MD-PhD for dual-degree programs, or Residency for residency programs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CustomInput
            label="Phone Number"
            placeholder="e.g. (123) 456-7890"
            value={formData.phoneNumber}
            onChange={(e) => updateField("phoneNumber", e.target.value)}
          />

          <CustomInput
            label="University Website"
            placeholder="https://example.com"
            value={formData.website}
            onChange={(e) => updateField("website", e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#B6B6B6] rounded-lg px-4 py-2 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isLoading}
            className="bg-primaryColor text-white rounded-lg px-4 py-2 cursor-pointer disabled:opacity-60"
          >
            {isLoading ? "Saving..." : "Save Program"}
          </button>
        </div>
      </div>
    </div>
  );
}

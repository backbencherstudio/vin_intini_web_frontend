"use client";

import { cn } from "@/lib/utils";
import { CloudUpload, FileText, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";

/** The server takes up to 10 files of 10 MB each (IndustryJobApplicationController). */
export const MAX_APPLICATION_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"];

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/**
 * The files sent with a job application: one drop area to start with, then the chosen
 * files with "Add more file" under them, so a resume, a CV and more can go together
 * (client feedback 2027-01-02).
 */
export default function ApplicationFilesField({
  files,
  onChange,
  error,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = (picked: FileList | null | undefined) => {
    if (!picked?.length) return;

    const next = [...files];
    for (const file of Array.from(picked)) {
      const ext = `.${file.name.split(".").pop()?.toLowerCase()}`;
      if (!EXTENSIONS.includes(ext)) {
        toast.error(`${file.name}: please use PDF, Word, JPG or PNG.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name} is larger than 10 MB.`);
        continue;
      }
      if (next.some((f) => f.name === file.name && f.size === file.size)) {
        continue;
      }
      if (next.length >= MAX_APPLICATION_FILES) {
        toast.error(`You can attach up to ${MAX_APPLICATION_FILES} files.`);
        break;
      }
      next.push(file);
    }
    onChange(next);
  };

  const removeFile = (index: number) =>
    onChange(files.filter((_, i) => i !== index));

  const openPicker = () => inputRef.current?.click();

  return (
    <div className="w-full min-w-0 space-y-2">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={EXTENSIONS.join(",")}
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {files.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          onClick={openPicker}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-7 text-center transition-colors",
            isDragging
              ? "border-primaryColor bg-primaryColor/5"
              : error
                ? "border-red-500 bg-red-50/20"
                : "border-borderColor bg-white hover:border-primaryColor",
          )}
        >
          <CloudUpload
            className="mb-2 h-7 w-7 text-headerColor"
            strokeWidth={1.5}
          />
          <p className="text-sm text-descriptionColor">
            Drag and drop your file, or{" "}
            <span className="font-medium text-[#009da0] hover:underline">
              choose here
            </span>
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Support file: PDF, Word, JPG, PNG (up to 10 MB each)
          </p>
        </div>
      ) : (
        <ul
          className="space-y-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}`}
              className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border border-borderColor bg-gray-50 p-2.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <FileText className="h-5 w-5 shrink-0 text-primaryColor" />
                <div className="min-w-0 text-left">
                  <p
                    className="truncate text-xs font-medium text-headerColor"
                    title={file.name}
                  >
                    {file.name}
                  </p>
                  <p className="text-[11px] text-grayColor1">
                    {formatSize(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="shrink-0 cursor-pointer rounded p-1 text-grayColor1 transition hover:text-red-500"
                title="Remove file"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && files.length < MAX_APPLICATION_FILES && (
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-primaryColor px-3 py-1.5 text-sm font-medium text-primaryColor transition-colors hover:bg-primaryColor/5"
        >
          <Plus className="h-4 w-4" />
          Add more file
        </button>
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

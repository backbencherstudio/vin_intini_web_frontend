"use client";

import { UploadCloud } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
} from "react";

interface UseChatFileDropOptions {
  disabled?: boolean;
  onFilesDropped: (files: File[]) => void;
}

function hasTransferFiles(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  const types = Array.from(dataTransfer.types || []);
  return types.includes("Files");
}

/**
 * Provides container-wide HTML5 drag-and-drop handlers for chat file attachments
 * while guarding against child-element dragleave flicker and non-file drags.
 */
export function useChatFileDrop({
  disabled = false,
  onFilesDropped,
}: UseChatFileDropOptions) {
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const dragDepthRef = useRef(0);

  const resetDragState = useCallback(() => {
    dragDepthRef.current = 0;
    setIsDraggingFiles(false);
  }, []);

  useEffect(() => {
    if (!isDraggingFiles) return;
    const handleWindowReset = () => {
      resetDragState();
    };
    window.addEventListener("dragend", handleWindowReset);
    window.addEventListener("drop", handleWindowReset);
    window.addEventListener("blur", handleWindowReset);
    return () => {
      window.removeEventListener("dragend", handleWindowReset);
      window.removeEventListener("drop", handleWindowReset);
      window.removeEventListener("blur", handleWindowReset);
    };
  }, [isDraggingFiles, resetDragState]);

  const onDragEnter = useCallback(
    (e: DragEvent<HTMLElement>) => {
      if (disabled || !hasTransferFiles(e.dataTransfer)) return;
      e.preventDefault();
      e.stopPropagation();
      dragDepthRef.current += 1;
      setIsDraggingFiles(true);
    },
    [disabled],
  );

  const onDragOver = useCallback(
    (e: DragEvent<HTMLElement>) => {
      if (!hasTransferFiles(e.dataTransfer)) return;
      e.preventDefault();
      e.stopPropagation();
      if (disabled) {
        if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
        return;
      }
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
      if (!isDraggingFiles) {
        setIsDraggingFiles(true);
      }
    },
    [disabled, isDraggingFiles],
  );

  const onDragLeave = useCallback((e: DragEvent<HTMLElement>) => {
    if (!hasTransferFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFiles(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: DragEvent<HTMLElement>) => {
      if (!hasTransferFiles(e.dataTransfer)) return;
      e.preventDefault();
      e.stopPropagation();
      resetDragState();
      if (disabled) return;

      const droppedFiles = Array.from(e.dataTransfer?.files || []);
      if (droppedFiles.length > 0) {
        onFilesDropped(droppedFiles);
      }
    },
    [disabled, onFilesDropped, resetDragState],
  );

  return {
    isDraggingFiles: !disabled && isDraggingFiles,
    dropHandlers: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  };
}

export function FileDropOverlay({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-white/88 backdrop-blur-[2px] p-4 animate-in fade-in duration-100"
      aria-hidden="true"
    >
      <div className="w-full max-w-sm rounded-2xl border-2 border-dashed border-primaryColor bg-[#EBFBFA]/80 px-6 py-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primaryColor/15 text-primaryColor">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-headerColor">
          Drop files to attach
        </p>
        <p className="mt-1 text-xs text-descriptionColor">
          Images, videos, PDFs, or documents (up to 10 files)
        </p>
      </div>
    </div>
  );
}

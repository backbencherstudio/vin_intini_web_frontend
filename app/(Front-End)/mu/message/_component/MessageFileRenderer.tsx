"use client";

import { downloadChatAttachment } from "@/lib/downloadChatFile";
import { Download, FileArchive, FileIcon, FileText } from "lucide-react";
import Image from "next/image";
import toast from "react-hot-toast";
import SmartVideoPlayer from "./SmartVideoPlayer";
import VoiceMessagePlayer from "./VoiceMessagePlayer";

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function MessageFileRenderer({
  msg,
  variant,
  isIndustry = false,
  onViewFile,
}: {
  msg: any;
  variant: "sender" | "receiver";
  isIndustry?: boolean;
  onViewFile?: (url: string) => void;
}) {
  const fileName = msg?.file_name || "";
  const fileUrl = msg?.file_url || "";
  const category = (msg?.file_category || "").toLowerCase();
  const msgType = (msg?.type || "").toLowerCase();

  const isVoiceOrAudio =
    msgType === "voice" ||
    category === "audio" ||
    /\.(mp3|wav|ogg|m4a|aac|weba)$/i.test(fileName || fileUrl);

  const isImage =
    category === "image" ||
    /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i.test(fileName || fileUrl);

  const isVideo =
    !isVoiceOrAudio &&
    (category === "video" ||
      /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(fileName || fileUrl));

  const isPdf = category === "pdf" || /\.pdf$/i.test(fileName || fileUrl);
  const isArchive = /\.(zip|rar|7z|tar|gz)$/i.test(fileName || fileUrl);
  const sizeLabel = formatBytes(msg?.file_size);

  const handleDownload = async () => {
    try {
      await downloadChatAttachment({
        url: fileUrl,
        fileName,
        messageId: msg?.id,
        isIndustry,
      });
    } catch {
      onViewFile?.(fileUrl);
      toast.error("Opened file in new tab.");
    }
  };

  if (isVoiceOrAudio) {
    return (
      <VoiceMessagePlayer
        audioUrl={fileUrl}
        duration={msg?.duration}
        variant={variant}
      />
    );
  }

  if (isImage) {
    return (
      <div className="relative group/img w-44 sm:w-64 max-w-full h-36 sm:h-48 mt-1 rounded-lg overflow-hidden bg-gray-100">
        <Image
          src={fileUrl}
          alt={fileName || "image"}
          width={600}
          height={600}
          loading="lazy"
          unoptimized={fileUrl.startsWith("blob:")}
          onClick={() => onViewFile?.(fileUrl)}
          className="w-full h-full object-cover cursor-pointer"
        />
        {Number(msg?.id) > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleDownload();
            }}
            aria-label="Download image"
            title="Download image"
            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/55 hover:bg-black/75 text-white opacity-100 md:opacity-0 md:group-hover/img:opacity-100 transition cursor-pointer shadow"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  if (isVideo) {
    return (
      <SmartVideoPlayer
        src={fileUrl}
        fileName={fileName}
        onViewFile={onViewFile}
      />
    );
  }

  const chipClass =
    variant === "sender"
      ? "flex items-center gap-2.5 bg-white/95 border border-[#C5E7ED] text-headerColor rounded-lg px-3 py-2 text-xs cursor-pointer hover:bg-white transition mt-1"
      : "flex items-center gap-2.5 bg-[#F8FAFB] text-headerColor rounded-lg px-3 py-2 text-xs cursor-pointer hover:bg-gray-100 transition border border-gray-200 mt-1";

  return (
    <div className={chipClass} onClick={() => void handleDownload()}>
      {isPdf ? (
        <FileText className="w-4 h-4 text-red-500 shrink-0" />
      ) : isArchive ? (
        <FileArchive className="w-4 h-4 text-amber-600 shrink-0" />
      ) : (
        <FileIcon className="w-4 h-4 text-primaryColor shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <span className="block truncate max-w-[160px] sm:max-w-44 font-medium">
          {fileName || (isPdf ? "PDF Document" : "Attachment")}
        </span>
        {sizeLabel && (
          <span className="block text-[10px] text-gray-400">{sizeLabel}</span>
        )}
      </div>
      <Download className="w-3.5 h-3.5 text-gray-500 shrink-0" />
    </div>
  );
}

export default MessageFileRenderer;

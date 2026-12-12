"use client";

import SmartEmojiPicker from "@/components/reusable/SmartEmojiPicker";
import {
  registerMediaPlayback,
  unregisterMediaPlayback,
} from "@/lib/mediaPlayback";
import { AttatchIcon, SendIcon, VoiceIcon } from "@/public/svgIcons/Icons";
import {
  FileArchive,
  FileIcon,
  FileText,
  Image as ImageIcon,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
} from "react";
import toast from "react-hot-toast";
import { IoClose } from "react-icons/io5";
import { getMessagePreview, isImageMessage } from "./MessageBubble";
import { useVoiceRecorder } from "./useVoiceRecorder";

const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_BATCH = 10;
const BLOCKED_EXTENSIONS = new Set([
  "svg",
  "html",
  "htm",
  "xhtml",
  "js",
  "mjs",
  "php",
  "phtml",
  "exe",
  "sh",
  "bat",
  "cmd",
  "ps1",
  "vbs",
  "jar",
  "msi",
  "dll",
]);

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExt(file: File): string {
  return file.name.split(".").pop()?.toLowerCase() || "";
}

function validateAttachment(file: File): string | null {
  const ext = getFileExt(file);
  if (
    BLOCKED_EXTENSIONS.has(ext) ||
    file.type === "image/svg+xml" ||
    file.type === "text/html"
  ) {
    return `"${file.name}" is not an allowed file type in messaging.`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `"${file.name}" exceeds the 100 MB size limit.`;
  }
  return null;
}

interface MessageInputBarProps {
  isConnected: any;
  isBlocked?: boolean;
  blockedByMe?: boolean;
  isConversationLoading: boolean;
  isConversationError: boolean;
  onRetryLoadConversation: () => void;
  replyTo: any;
  onTyping: (isTyping?: boolean) => void;
  onCancelReply: () => void;
  onSendText: (content: string, files: File[]) => Promise<boolean>;
  onSendVoice: (blob: Blob) => void;
  addFilesRef?: MutableRefObject<((files: File[]) => void) | null>;
}

export default function MessageInputBar({
  isConnected,
  isBlocked = false,
  blockedByMe = false,
  isConversationLoading,
  isConversationError,
  onRetryLoadConversation,
  replyTo,
  onTyping,
  onCancelReply,
  onSendText,
  onSendVoice,
  addFilesRef,
}: MessageInputBarProps) {
  const [inputValue, setInputValue] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputValueRef = useRef("");
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const previewItems = useMemo(
    () =>
      attachments.map((file) => {
        const isImg = file.type.startsWith("image/");
        const isVid = file.type.startsWith("video/");
        return {
          file,
          isImg,
          isVid,
          previewUrl: isImg || isVid ? URL.createObjectURL(file) : null,
        };
      }),
    [attachments],
  );

  useEffect(() => {
    return () => {
      previewItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, [previewItems]);

  const {
    isRecording,
    recordingSeconds,
    recordedDuration,
    recordingBlob,
    audioLevels,
    toggleRecording,
    cancelRecording,
    sendRecording,
    discardRecording,
    formatRecordingTime,
  } = useVoiceRecorder(onSendVoice, isBlocked);

  const previewUrl = useMemo(
    () => (recordingBlob ? URL.createObjectURL(recordingBlob) : null),
    [recordingBlob],
  );
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pausePreviewAudio = useCallback(() => {
    const audio = previewAudioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPreviewPlaying(false);
  }, []);

  useEffect(() => {
    return () => unregisterMediaPlayback(pausePreviewAudio);
  }, [pausePreviewAudio]);

  const handleDiscardVoice = () => {
    pausePreviewAudio();
    setPreviewCurrentTime(0);
    setPreviewDuration(0);
    discardRecording();
  };

  const handleTogglePreviewPlay = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (isPreviewPlaying) {
      audio.pause();
      return;
    }
    registerMediaPlayback(pausePreviewAudio);
    void audio
      .play()
      .then(() => setIsPreviewPlaying(true))
      .catch((err) => console.error("Voice preview playback error", err));
  };

  const effectivePreviewDuration =
    previewDuration > 0 ? previewDuration : recordedDuration || recordingSeconds;
  const previewProgress =
    effectivePreviewDuration > 0
      ? Math.min(100, (previewCurrentTime / effectivePreviewDuration) * 100)
      : 0;

  const handleSeekPreview = (e: MouseEvent<HTMLDivElement>) => {
    const audio = previewAudioRef.current;
    if (!audio || !effectivePreviewDuration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const nextTime = clickRatio * effectivePreviewDuration;
    audio.currentTime = nextTime;
    setPreviewCurrentTime(nextTime);
  };

  const appendFiles = useCallback(
    (incoming: File[]) => {
      if (isBlocked || incoming.length === 0) return;

      const accepted: File[] = [];
      for (const file of incoming) {
        const errorMsg = validateAttachment(file);
        if (errorMsg) {
          toast.error(errorMsg);
          continue;
        }
        accepted.push(file);
      }

      if (accepted.length === 0) return;

      setAttachments((prev) => {
        const existingKeys = new Set(
          prev.map((f) => `${f.name}:${f.size}:${f.lastModified}`),
        );
        const unique = accepted.filter(
          (f) => !existingKeys.has(`${f.name}:${f.size}:${f.lastModified}`),
        );
        const combined = [...prev, ...unique];
        if (combined.length > MAX_ATTACHMENTS_PER_BATCH) {
          toast.error(
            `You can send up to ${MAX_ATTACHMENTS_PER_BATCH} attachments at once.`,
          );
          return combined.slice(0, MAX_ATTACHMENTS_PER_BATCH);
        }
        return combined;
      });
    },
    [isBlocked],
  );

  useEffect(() => {
    if (!addFilesRef) return;
    addFilesRef.current = appendFiles;
    return () => {
      addFilesRef.current = null;
    };
  }, [addFilesRef, appendFiles]);

  const syncTextareaSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart ?? inputValueRef.current.length,
      end: el.selectionEnd ?? inputValueRef.current.length,
    };
  };

  const handleInputChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (isBlocked) return;
    const nextValue = e.target.value;
    inputValueRef.current = nextValue;
    selectionRef.current = {
      start: e.target.selectionStart ?? nextValue.length,
      end: e.target.selectionEnd ?? nextValue.length,
    };
    setInputValue(nextValue);

    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
    }

    onTyping(nextValue.trim().length > 0);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    appendFiles(selected);
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (isBlocked) return;
    const pastedFiles = Array.from(e.clipboardData?.files || []);
    if (pastedFiles.length > 0) {
      appendFiles(pastedFiles);
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSend = async () => {
    if (isBlocked) return;
    if (recordingBlob) {
      pausePreviewAudio();
      setPreviewCurrentTime(0);
      setPreviewDuration(0);
      await sendRecording();
      onTyping(false);
      return;
    }

    const content = inputValue.trim();
    if (!content && attachments.length === 0) return;

    const sent = await onSendText(content, attachments);
    if (!sent) return;

    onTyping(false);
    inputValueRef.current = "";
    selectionRef.current = { start: 0, end: 0 };
    setInputValue("");
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    const textarea = textareaRef.current;
    const currentText = inputValueRef.current;
    const isFocused = Boolean(textarea && document.activeElement === textarea);
    const rawStart =
      isFocused && textarea?.selectionStart != null
        ? textarea.selectionStart
        : selectionRef.current.start;
    const rawEnd =
      isFocused && textarea?.selectionEnd != null
        ? textarea.selectionEnd
        : selectionRef.current.end;
    const start = Math.max(0, Math.min(rawStart, currentText.length));
    const end = Math.max(start, Math.min(rawEnd, currentText.length));

    const nextValue =
      currentText.slice(0, start) + emoji + currentText.slice(end);
    const cursorPos = start + emoji.length;

    inputValueRef.current = nextValue;
    selectionRef.current = { start: cursorPos, end: cursorPos };
    setInputValue(nextValue);
    onTyping(nextValue.trim().length > 0);

    // Focusing <textarea> on mobile forces the soft keyboard open and pushes/hides the emoji picker.
    const isTouchOrMobile =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
    if (textarea && !isTouchOrMobile) {
      requestAnimationFrame(() => {
        textarea.focus({ preventScroll: true });
        textarea.setSelectionRange(cursorPos, cursorPos);
      });
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  // Connected members, or a paid member on either side; Basic members need a connection.
  const isConnectedUser = isConnected?.can_message ?? isConnected?.is_connected;
  const canSend = Boolean(
    inputValue.trim().length > 0 || attachments.length > 0 || recordingBlob,
  );

  return (
    <div className="px-2 sm:px-3 py-2 sm:py-2.5 border-t border-gray-100 flex flex-col mt-auto bg-white">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {replyTo && !isBlocked && (
        <div className="flex items-center gap-2.5 bg-[#F3F4F6] border-l-4 border-primaryColor rounded-r-lg px-3 py-2 text-xs mb-2">
          {isImageMessage(replyTo) && replyTo?.file_url && (
            <div className="w-10 h-10 rounded-md overflow-hidden shrink-0 bg-gray-200 border border-gray-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={replyTo.file_url}
                alt={replyTo?.file_name || "Photo"}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <span className="block font-medium text-headerColor truncate">
              Replying to {replyTo.is_mine ? "your own message" : replyTo?.sender_name || "message"}
            </span>
            <span className="flex items-center gap-1 truncate text-descriptionColor mt-0.5">
              {isImageMessage(replyTo) && <ImageIcon className="w-3 h-3 shrink-0" />}
              <span className="truncate">{getMessagePreview(replyTo)}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="ml-auto text-red-500 cursor-pointer shrink-0"
          >
            <IoClose className="text-base" />
          </button>
        </div>
      )}

      {previewItems.length > 0 && !isBlocked && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2.5 mb-2 border-b border-gray-100">
          {previewItems.map(({ file, isImg, isVid, previewUrl }, index) => {
            const ext = getFileExt(file);
            const isPdf = ext === "pdf";
            const isArchive = /^(zip|rar|7z|tar|gz)$/.test(ext);
            const key = `${file.name}:${file.size}:${file.lastModified}`;

            if (isImg && previewUrl) {
              return (
                <div
                  key={key}
                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 shrink-0 group"
                  title={`${file.name} (${formatFileSize(file.size)})`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(index)}
                    aria-label={`Remove ${file.name}`}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            }

            if (isVid && previewUrl) {
              return (
                <div
                  key={key}
                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 bg-black shrink-0"
                  title={`${file.name} (${formatFileSize(file.size)})`}
                >
                  <video
                    src={previewUrl}
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-85"
                  />
                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                      <Play className="w-3 h-3 fill-current ml-0.5" />
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(index)}
                    aria-label={`Remove ${file.name}`}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={key}
                className="relative flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-2.5 py-2 pr-7 max-w-52 shrink-0"
                title={file.name}
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                  {isPdf ? (
                    <FileText className="w-4 h-4 text-red-500" />
                  ) : isArchive ? (
                    <FileArchive className="w-4 h-4 text-amber-600" />
                  ) : (
                    <FileIcon className="w-4 h-4 text-primaryColor" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-headerColor truncate">
                    {file.name}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveAttachment(index)}
                  aria-label={`Remove ${file.name}`}
                  className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-gray-200 hover:bg-red-500 hover:text-white text-gray-600 flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}

          {previewItems.length < MAX_ATTACHMENTS_PER_BATCH && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add more files"
              title="Add more images or files"
              className="w-16 h-16 rounded-xl border border-dashed border-gray-300 hover:border-primaryColor hover:bg-primaryColor/5 text-gray-400 hover:text-primaryColor flex flex-col items-center justify-center gap-0.5 shrink-0 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="text-[10px] font-medium">Add</span>
            </button>
          )}
        </div>
      )}

      {isConversationError ? (
        <div className="text-center text-sm text-gray-500 py-3" role="alert">
          Couldn’t load this conversation.{" "}
          <button
            type="button"
            onClick={onRetryLoadConversation}
            className="text-primaryColor underline underline-offset-2 cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : isBlocked && !isConversationLoading ? (
        <div className="text-center text-sm text-gray-500 py-3" role="status">
          {blockedByMe
            ? "You have blocked this user. Unblock them from the menu above to send messages."
            : "Messaging is unavailable with this user."}
        </div>
      ) : isConnectedUser || isConversationLoading ? (
        isRecording ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={cancelRecording}
              aria-label="Discard voice recording"
              title="Discard recording"
              className="p-2 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>

            <div className="flex-1 min-w-0 flex items-center gap-3 rounded-full border border-red-200 bg-red-50/75 px-3.5 py-2">
              <div className="flex items-center gap-2 shrink-0">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
                <span className="text-xs font-semibold text-red-600 tabular-nums">
                  {formatRecordingTime(recordingSeconds)}
                </span>
              </div>

              <div
                className="flex-1 flex items-center gap-[3px] h-5 overflow-hidden"
                aria-hidden="true"
              >
                {audioLevels.map((level, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.round(level * 100)}%` }}
                    className="flex-1 min-w-[2px] rounded-full bg-red-400 transition-[height] duration-100"
                  />
                ))}
              </div>

              <span className="hidden sm:inline text-[11px] font-medium text-red-500 shrink-0">
                Recording…
              </span>
            </div>

            <button
              type="button"
              onClick={toggleRecording}
              aria-label="Stop voice recording"
              title="Stop recording"
              className="w-9 h-9 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition shadow-xs cursor-pointer shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        ) : recordingBlob && previewUrl ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <audio
              ref={previewAudioRef}
              src={previewUrl}
              preload="metadata"
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (dur && Number.isFinite(dur) && dur !== Infinity) {
                  setPreviewDuration(dur);
                }
              }}
              onTimeUpdate={(e) => setPreviewCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => {
                setIsPreviewPlaying(false);
                setPreviewCurrentTime(0);
              }}
              onPause={() => setIsPreviewPlaying(false)}
            />

            <button
              type="button"
              onClick={handleDiscardVoice}
              aria-label="Discard voice recording"
              title="Discard voice message"
              className="p-2 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>

            <div className="flex-1 min-w-0 flex items-center gap-2.5 rounded-full border border-primaryColor/25 bg-primaryColor/8 px-3 py-1.5">
              <button
                type="button"
                onClick={handleTogglePreviewPlay}
                aria-label={isPreviewPlaying ? "Pause voice preview" : "Play voice preview"}
                className="w-8 h-8 rounded-full bg-primaryColor text-white hover:opacity-90 flex items-center justify-center shrink-0 shadow-xs transition cursor-pointer"
              >
                {isPreviewPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              <div
                onClick={handleSeekPreview}
                role="slider"
                aria-label="Seek voice preview"
                aria-valuemin={0}
                aria-valuemax={Math.round(effectivePreviewDuration)}
                aria-valuenow={Math.round(previewCurrentTime)}
                tabIndex={0}
                className="flex-1 h-6 flex items-center gap-[3px] cursor-pointer py-0.5 min-w-0"
              >
                {audioLevels.map((level, idx) => {
                  const barPercent = (idx / audioLevels.length) * 100;
                  const played = barPercent <= previewProgress;
                  const heightPercent = Math.max(22, Math.round(level * 100));
                  return (
                    <span
                      key={idx}
                      style={{ height: `${heightPercent}%` }}
                      className={`flex-1 min-w-[2px] rounded-full transition-colors duration-150 ${
                        played ? "bg-primaryColor" : "bg-primaryColor/25"
                      }`}
                    />
                  );
                })}
              </div>

              <span className="text-xs font-medium tabular-nums text-headerColor shrink-0">
                {isPreviewPlaying
                  ? formatRecordingTime(previewCurrentTime)
                  : formatRecordingTime(effectivePreviewDuration)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleSend()}
              aria-label="Send voice message"
              title="Send voice message"
              className="bg-primaryColor text-white p-2.5 rounded-lg hover:opacity-95 shadow-xs transition cursor-pointer shrink-0"
            >
              <SendIcon />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 sm:gap-2 rounded-xl border border-gray-200/90 bg-[#F8FAFB] focus-within:bg-white focus-within:border-primaryColor/50 focus-within:ring-2 focus-within:ring-primaryColor/10 px-1.5 sm:px-2 py-1 transition-colors">
            <button
              type="button"
              disabled={isConversationLoading}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach images or files"
              title="Attach images or files"
              className="cursor-pointer p-1 sm:p-1.5 rounded-full hover:bg-gray-200/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <AttatchIcon className="w-4.5 h-4.5" />
            </button>

            <button
              type="button"
              disabled={isConversationLoading}
              onClick={toggleRecording}
              aria-label="Record voice message"
              title="Record voice message"
              className="p-1 sm:p-1.5 flex items-center justify-center rounded-full text-descriptionColor hover:bg-gray-200/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              <VoiceIcon className="w-4.5 h-4.5" />
            </button>

            <SmartEmojiPicker
              onEmojiSelect={handleEmojiSelect}
              iconClassName="w-5 h-5 text-descriptionColor cursor-pointer hover:opacity-80"
              height={250}
            />

            <textarea
              ref={textareaRef}
              rows={1}
              value={inputValue}
              disabled={isConversationLoading}
              onChange={handleInputChange}
              onSelect={syncTextareaSelection}
              onClick={syncTextareaSelection}
              onKeyUp={syncTextareaSelection}
              onBlur={syncTextareaSelection}
              onPaste={handlePaste}
              onKeyDown={handleKeyDown}
              placeholder="Write a message..."
              className="w-full min-w-0 min-h-[36px] max-h-28 resize-none bg-transparent py-1.5 px-1 text-sm sm:text-[14.5px] leading-6 text-headerColor placeholder:text-grayColor1 focus:outline-none"
            />

            <button
              type="button"
              disabled={!canSend || isConversationLoading}
              onClick={() => void handleSend()}
              aria-label="Send message"
              className={`p-2 rounded-lg transition-colors shrink-0 ${
                canSend && !isConversationLoading
                  ? "bg-primaryColor text-white shadow-xs cursor-pointer hover:opacity-95"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              <SendIcon />
            </button>
          </div>
        )
      ) : (
        <div className="text-center text-sm text-gray-500 py-3">
          Connect with this member to message them, or upgrade to Premium or
          Industry Pro to message anyone directly.
        </div>
      )}
    </div>
  );
}

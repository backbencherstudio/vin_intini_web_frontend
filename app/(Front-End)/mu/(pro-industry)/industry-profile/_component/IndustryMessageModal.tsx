"use client";

import MessageBubble, {
  getMessagePreview,
  shouldGroupWithPrevious,
} from "@/app/(Front-End)/mu/message/_component/MessageBubble";
import MessageContextMenu from "@/app/(Front-End)/mu/message/_component/MessageContextMenu";
import MessageInputBar from "@/app/(Front-End)/mu/message/_component/MessageInputBar";
import {
  ConfirmDialog,
  formatMessageDateLabel,
  ImageLightboxModal,
  isSameMessageDay,
  NewMessagePill,
  ScrollToBottomButton,
  SeenAvatar,
  UnreadMessagesDivider,
  type PreviewImageTarget,
} from "@/app/(Front-End)/mu/message/_component/MessagingModals";
import SafetyMenuDialog from "@/app/(Front-End)/mu/message/_component/SafetyMenuDialog";
import TypingIndicator from "@/app/(Front-End)/mu/message/_component/TypingIndicator";
import {
  FileDropOverlay,
  useChatFileDrop,
} from "@/app/(Front-End)/mu/message/_component/useChatFileDrop";
import { useMessageScroller } from "@/app/(Front-End)/mu/message/_component/useMessageScroller";
import { useReplyJump } from "@/app/(Front-End)/mu/message/_component/useReplyJump";
import ReportDialog from "@/components/reusable/ReportDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useDeleteIndustryMessageMutation,
  useReactIndustryMessageMutation,
  useSendIndustryMessageMutation,
  useStartIndustryConversationWithIndustryMutation,
} from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { useBlockStatusSync } from "@/lib/userChannel";
import emptyImage from "@/public/empty_user.jpg";
import { Loader2, MessageSquare } from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type UIEvent,
} from "react";
import toast from "react-hot-toast";
import { useIndustryConversationEcho } from "../../industry-message/_component/useIndustryConversationEcho";
import { useIndustryConversationMessages } from "../../industry-message/_component/useIndustryConversationMessages";

interface IndustryMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  industryId: number | string;
  industryData: any;
  initialConversationId?: number | string | null;
}

function getFileCategory(file: File | null) {
  if (!file) return null;
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.includes("pdf")) return "pdf";
  return "file";
}

function getMessageType(file: File | null) {
  if (!file) return "text";
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return "file";
}

export default function IndustryMessageModal({
  isOpen,
  onClose,
  industryId,
  industryData,
  initialConversationId = null,
}: IndustryMessageModalProps) {
  const [conversationId, setConversationId] = useState<string>("");
  const [startConversation, { isLoading: isStarting }] =
    useStartIndustryConversationWithIndustryMutation();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const [sendMessage] = useSendIndustryMessageMutation();
  const [reactMessage] = useReactIndustryMessageMutation();
  const [deleteMessage] = useDeleteIndustryMessageMutation();

  const [replyTo, setReplyTo] = useState<any>(null);
  const [contextMenu, setContextMenu] = useState<{
    msg: any;
    x: number;
    y: number;
  } | null>(null);
  const [reportTargetMsg, setReportTargetMsg] = useState<any>(null);
  const [pendingDeleteMsg, setPendingDeleteMsg] = useState<any>(null);
  const [isDeletingMsg, setIsDeletingMsg] = useState(false);
  const [previewImage, setPreviewImage] = useState<PreviewImageTarget | null>(null);
  const [newIncomingCount, setNewIncomingCount] = useState(0);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);
  const [firstUnreadMessageId, setFirstUnreadMessageId] = useState<number | null>(null);
  const [unreadDividerCount, setUnreadDividerCount] = useState(0);

  const optimisticIdRef = useRef(0);
  const prefetchedCursorRef = useRef<string | null>(null);
  const hasPendingServerUnreadRef = useRef(false);
  const markReadInFlightRef = useRef(false);
  const newIncomingCountRef = useRef(0);
  const chatMessagesRef = useRef<any[]>([]);
  const activeConvIdRef = useRef(conversationId);

  useEffect(() => {
    newIncomingCountRef.current = newIncomingCount;
  }, [newIncomingCount]);

  useEffect(() => {
    activeConvIdRef.current = conversationId;
  }, [conversationId]);

  const {
    containerRef,
    contentRef,
    isNearBottom,
    scrollToBottom,
    requestScrollToBottom,
    captureScrollSnapshot,
    updatePinnedState,
    onLayoutCommit,
    resetScrollState,
  } = useMessageScroller();

  useEffect(() => {
    if (!isOpen || !industryId) {
      setConversationId("");
      return;
    }

    if (initialConversationId) {
      setConversationId(String(initialConversationId));
      return;
    }

    setConversationId("");
    let isMounted = true;
    startConversation(industryId)
      .unwrap()
      .then((res: any) => {
        if (isMounted && res?.data?.id) {
          setConversationId(String(res.data.id));
        }
      })
      .catch((err: any) => {
        console.error("Failed to start industry conversation", err);
        toast.error(err?.data?.message || "Failed to open conversation.");
        onCloseRef.current();
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, industryId, initialConversationId, startConversation]);

  const { data: profileData } = useGetUserProfileQuery("profile");
  const currentUserId = profileData?.user?.id;

  const handleInitialLoaded = useCallback(
    () => requestScrollToBottom(false),
    [requestScrollToBottom],
  );

  const {
    conversation,
    chatMessages,
    isInitialLoading,
    retryLoadConversation,
    isLoadingOlder,
    nextCursor,
    hasMore,
    appendMessage,
    prependOlderMessages,
    replaceMessage,
    removeMessage,
    updateMessageReactions,
    markMessagesSeenUpTo,
    updateBlockStatus,
    markConversationRead,
    loadOlderPage,
    syncMessagesAfter,
  } = useIndustryConversationMessages(conversationId, handleInitialLoaded);

  useEffect(() => {
    chatMessagesRef.current = chatMessages;
  }, [chatMessages]);

  const { highlightedId, jumpToMessage } = useReplyJump({
    conversationId,
    containerRef,
    chatMessages,
    nextCursor,
    hasMore,
    loadOlderPage,
    prependOlderMessages,
    captureScrollSnapshot,
  });

  const ownerId = conversation?.industry?.owner_id ?? industryData?.created_by;
  const isModalBlocked = Boolean(conversation?.industry?.is_blocked);
  const isModalBlockedByMe = Boolean(conversation?.industry?.blocked_by_me);

  useBlockStatusSync(currentUserId, ownerId, ({ isBlocked, blockedByMe }) => {
    updateBlockStatus(isBlocked, blockedByMe);
    if (isBlocked) {
      setReplyTo(null);
      setContextMenu(null);
    }
    void retryLoadConversation?.();
  });

  const flushMarkAsRead = useCallback(
    async (force = false) => {
      if (!conversationId || markReadInFlightRef.current) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      if (!force && !hasPendingServerUnreadRef.current && newIncomingCountRef.current <= 0) {
        return;
      }

      markReadInFlightRef.current = true;
      hasPendingServerUnreadRef.current = false;
      setNewIncomingCount(0);
      try {
        await markConversationRead(conversationId);
      } catch {
        hasPendingServerUnreadRef.current = true;
      } finally {
        markReadInFlightRef.current = false;
      }
    },
    [conversationId, markConversationRead],
  );

  useEffect(() => {
    setReplyTo(null);
    setContextMenu(null);
    setReportTargetMsg(null);
    setPendingDeleteMsg(null);
    setNewIncomingCount(0);
    setShowScrollBottomBtn(false);
    setFirstUnreadMessageId(null);
    setUnreadDividerCount(0);
    hasPendingServerUnreadRef.current = false;
    prefetchedCursorRef.current = null;
    resetScrollState();
  }, [conversationId, resetScrollState]);

  const serverUnreadCount = Number(conversation?.unread_count ?? 0);
  // The newest message of mine the company has seen: its logo sits under it.
  const lastSeenMineId = useMemo(() => {
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      const m: any = chatMessages[i];
      if (!m?.is_mine || Number(m?.id) <= 0) continue;
      if (m?.is_seen) return Number(m.id);
    }
    return null;
  }, [chatMessages]);
  useEffect(() => {
    if (isInitialLoading || !conversationId || serverUnreadCount <= 0) return;

    hasPendingServerUnreadRef.current = true;
    const incoming = chatMessagesRef.current.filter(
      (m: any) => !m?.is_mine && Number(m?.id) > 0,
    );
    if (incoming.length > 0) {
      const n = Math.min(serverUnreadCount, incoming.length);
      setFirstUnreadMessageId(
        (prev) => prev ?? Number(incoming[incoming.length - n].id),
      );
      setUnreadDividerCount((prev) => (prev > 0 ? prev : serverUnreadCount));
    }
    const isVisible =
      typeof document === "undefined" || document.visibilityState === "visible";
    if (isVisible && isNearBottom(80)) {
      void flushMarkAsRead(true);
    }
  }, [conversationId, flushMarkAsRead, isInitialLoading, isNearBottom, serverUnreadCount]);

  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible" && isNearBottom(80)) {
        void flushMarkAsRead();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [flushMarkAsRead, isNearBottom]);

  const messagesById = useMemo(() => {
    const map = new Map<number, any>();
    for (const m of chatMessages) {
      map.set(Number(m.id), m);
    }
    return map;
  }, [chatMessages]);

  const getReplyText = useCallback(
    (replyId: any) => {
      const target = messagesById.get(Number(replyId));
      return target ? getMessagePreview(target) : "Original message";
    },
    [messagesById],
  );

  const getReplyTarget = useCallback(
    (replyId: any) => messagesById.get(Number(replyId)) ?? null,
    [messagesById],
  );

  const handleIncomingMessage = useCallback(
    async (data: any) => {
      const newMsg = data?.message?.id ? data.message : data;
      // Modal is always opened from user perspective; ignore echoes of user-sent messages
      if (!newMsg?.id || newMsg.is_mine || newMsg.sender_type === "user") return;
      const atBottom = isNearBottom(120);
      const isVisible =
        typeof document === "undefined" || document.visibilityState === "visible";

      appendMessage({ ...newMsg, is_mine: false });

      if (atBottom && isVisible) {
        requestScrollToBottom(false);
        setNewIncomingCount(0);
        hasPendingServerUnreadRef.current = false;
        try {
          await markConversationRead(newMsg.conversation_id ?? conversationId);
        } catch {
          hasPendingServerUnreadRef.current = true;
        }
      } else {
        hasPendingServerUnreadRef.current = true;
        // A batch that starts after the last one was read gets its own divider.
        const freshBatch = newIncomingCountRef.current <= 0;
        newIncomingCountRef.current += 1;
        setNewIncomingCount((prev) => prev + 1);
        if (freshBatch) {
          setFirstUnreadMessageId(Number(newMsg.id));
          setUnreadDividerCount(1);
        } else {
          setFirstUnreadMessageId((prev) => prev ?? Number(newMsg.id));
          setUnreadDividerCount((prev) => prev + 1);
        }
      }
    },
    [appendMessage, conversationId, isNearBottom, markConversationRead, requestScrollToBottom],
  );

  const handleMessageDeleted = useCallback(
    (data: any) => {
      if (data?.message_id) {
        removeMessage(Number(data.message_id));
      }
    },
    [removeMessage],
  );

  const handleReactionChanged = useCallback(
    (data: any) => {
      if (data?.message_id && data?.reactions) {
        updateMessageReactions(Number(data.message_id), data.reactions);
      }
    },
    [updateMessageReactions],
  );

  const handleConversationRead = useCallback(
    (data: any) => {
      if (data?.reader_type !== "user" && data?.last_read_message_id) {
        markMessagesSeenUpTo(Number(data.last_read_message_id));
      }
    },
    [markMessagesSeenUpTo],
  );

  const handleConnectionRestored = useCallback(() => {
    const lastId = chatMessagesRef.current.reduce(
      (maxId: number, m: any) => (Number(m.id) > maxId ? Number(m.id) : maxId),
      0,
    );
    if (lastId > 0) {
      void syncMessagesAfter(lastId);
    }
  }, [syncMessagesAfter]);

  const { isOtherUserTyping, whisperTyping } = useIndustryConversationEcho({
    conversationId,
    onMessageSent: handleIncomingMessage,
    onMessageDeleted: handleMessageDeleted,
    onReactionChanged: handleReactionChanged,
    onConversationRead: handleConversationRead,
    onConnectionRestored: handleConnectionRestored,
  });

  useLayoutEffect(() => {
    onLayoutCommit();
  }, [chatMessages, isOtherUserTyping, onLayoutCommit]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isOtherUserTyping) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom > 120) return;

    const id = requestAnimationFrame(() => scrollToBottom(false));
    return () => cancelAnimationFrame(id);
  }, [containerRef, isOtherUserTyping, scrollToBottom]);

  const handleScroll = async (e: UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    updatePinnedState();

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottomBtn(distanceFromBottom > 220);

    if (distanceFromBottom <= 80) {
      void flushMarkAsRead();
    }

    const prefetchThreshold = Math.max(400, container.clientHeight);
    if (
      container.scrollTop > prefetchThreshold ||
      isLoadingOlder ||
      !hasMore ||
      !nextCursor ||
      prefetchedCursorRef.current === nextCursor
    ) {
      return;
    }

    const fetchConvId = conversationId;
    prefetchedCursorRef.current = nextCursor;
    const res = await loadOlderPage(nextCursor);
    if (activeConvIdRef.current !== fetchConvId) return;
    if (!res?.data?.length) {
      prefetchedCursorRef.current = null;
      return;
    }

    if (containerRef.current) {
      captureScrollSnapshot(containerRef.current);
    }
    prependOlderMessages(res.data);
  };

  const openContextMenuAt = useCallback(
    (msg: any, x: number, y: number) => {
      if (
        Number(msg?.id) < 0 ||
        msg?.send_status === "sending" ||
        msg?.send_status === "failed" ||
        (isModalBlocked && !msg?.is_mine)
      ) {
        return;
      }
      setContextMenu({ msg, x, y });
    },
    [isModalBlocked],
  );

  const handleMessageContextMenu = useCallback(
    (msg: any) => (e: MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      openContextMenuAt(msg, e.clientX, e.clientY);
    },
    [openContextMenuAt],
  );

  const handleMenuCopy = useCallback(async () => {
    if (!contextMenu?.msg?.message || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(contextMenu.msg.message);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy message.");
    } finally {
      setContextMenu(null);
    }
  }, [contextMenu]);

  const sendSinglePayload = useCallback(
    async (
      content: string,
      file: File | null,
      targetReplyId?: number | string | null,
      existingTempId?: number,
      existingOptimistic?: any,
    ): Promise<boolean> => {
      if (!conversationId) return false;
      const fileType = getMessageType(file);
      const fileCategory = getFileCategory(file);

      const tempId = existingTempId ?? --optimisticIdRef.current;
      const objectUrl =
        existingOptimistic?.file_url ?? (file ? URL.createObjectURL(file) : null);
      const optimisticMsg = existingOptimistic ?? {
        id: tempId,
        send_status: "sending",
        conversation_id: Number(conversationId),
        is_mine: true,
        type: fileType,
        message: content || null,
        file_url: objectUrl,
        file_name: file?.name ?? null,
        file_size: file?.size ?? null,
        file_category: fileCategory,
        reply_to: targetReplyId ? messagesById.get(Number(targetReplyId)) ?? null : null,
        reactions: [],
        created_at: new Date().toISOString(),
        _retryPayload: { content, file, replyToId: targetReplyId ?? null },
      };

      if (!existingTempId) {
        requestScrollToBottom(false);
        setFirstUnreadMessageId(null);
        setUnreadDividerCount(0);
        if (hasPendingServerUnreadRef.current) {
          void flushMarkAsRead(true);
        }
        appendMessage(optimisticMsg);
      }

      const formData = new FormData();
      formData.append("type", fileType);
      if (content) formData.append("message", content);
      if (file) formData.append("file", file);
      if (targetReplyId) formData.append("reply_to_id", String(targetReplyId));

      try {
        const res = await sendMessage({
          conversationId,
          data: formData,
        }).unwrap();
        replaceMessage(tempId, res.data);
        return true;
      } catch (err: any) {
        console.error("Failed to send message", err);
        if (err?.status === 403) {
          removeMessage(tempId);
          void retryLoadConversation?.();
        } else {
          replaceMessage(tempId, {
            ...optimisticMsg,
            file_url: null,
            send_status: "failed",
          });
        }
        toast.error(err?.data?.message || "Failed to send message.");
        return false;
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    },
    [
      appendMessage,
      conversationId,
      flushMarkAsRead,
      messagesById,
      removeMessage,
      replaceMessage,
      requestScrollToBottom,
      retryLoadConversation,
      sendMessage,
    ],
  );

  const handleSendText = useCallback(
    async (content: string, files: File[]): Promise<boolean> => {
      if (!conversationId) return false;
      const repliedId = replyTo?.id ?? null;
      setReplyTo(null);

      if (files.length === 0) {
        return sendSinglePayload(content, null, repliedId);
      }

      const queued = files.map((file, idx) => {
        const tempId = --optimisticIdRef.current;
        const caption = idx === 0 ? content : "";
        const itemReplyId = idx === 0 ? repliedId : null;
        const objectUrl = URL.createObjectURL(file);
        const optimisticMsg = {
          id: tempId,
          send_status: "sending",
          conversation_id: Number(conversationId),
          is_mine: true,
          type: getMessageType(file),
          message: caption || null,
          file_url: objectUrl,
          file_name: file.name,
          file_size: file.size,
          file_category: getFileCategory(file),
          reply_to: itemReplyId ? messagesById.get(Number(itemReplyId)) ?? null : null,
          reactions: [],
          created_at: new Date().toISOString(),
          _retryPayload: { content: caption, file, replyToId: itemReplyId },
        };
        return { tempId, caption, file, itemReplyId, optimisticMsg };
      });

      requestScrollToBottom(false);
      setFirstUnreadMessageId(null);
      setUnreadDividerCount(0);
      if (hasPendingServerUnreadRef.current) {
        void flushMarkAsRead(true);
      }
      for (const item of queued) {
        appendMessage(item.optimisticMsg);
      }

      void (async () => {
        for (const item of queued) {
          await sendSinglePayload(
            item.caption,
            item.file,
            item.itemReplyId,
            item.tempId,
            item.optimisticMsg,
          );
        }
      })();

      return true;
    },
    [
      appendMessage,
      conversationId,
      flushMarkAsRead,
      messagesById,
      replyTo,
      requestScrollToBottom,
      sendSinglePayload,
    ],
  );

  const handleSendVoice = useCallback(
    async (blob: Blob, overrideReplyId?: number | string | null) => {
      if (!conversationId) return;

      const repliedId = overrideReplyId ?? replyTo?.id ?? null;
      if (overrideReplyId === undefined) {
        setReplyTo(null);
      }

      const tempId = --optimisticIdRef.current;
      const objectUrl = URL.createObjectURL(blob);
      const optimisticMsg = {
        id: tempId,
        send_status: "sending",
        conversation_id: Number(conversationId),
        is_mine: true,
        type: "voice",
        message: null,
        file_url: objectUrl,
        file_name: "voice.mp3",
        reply_to: repliedId ? messagesById.get(Number(repliedId)) ?? null : null,
        reactions: [],
        created_at: new Date().toISOString(),
        _retryVoiceBlob: blob,
        _retryReplyId: repliedId,
      };

      requestScrollToBottom(false);
      setFirstUnreadMessageId(null);
      setUnreadDividerCount(0);
      if (hasPendingServerUnreadRef.current) {
        void flushMarkAsRead(true);
      }
      appendMessage(optimisticMsg);

      const formData = new FormData();
      formData.append("type", "voice");
      formData.append("file", blob, "voice.mp3");
      if (repliedId) formData.append("reply_to_id", String(repliedId));

      try {
        const res = await sendMessage({
          conversationId,
          data: formData,
        }).unwrap();
        replaceMessage(tempId, res.data);
        URL.revokeObjectURL(objectUrl);
      } catch (err: any) {
        console.error("Failed to send voice message", err);
        if (err?.status === 403) {
          removeMessage(tempId);
          void retryLoadConversation?.();
        } else {
          replaceMessage(tempId, {
            ...optimisticMsg,
            file_url: null,
            send_status: "failed",
          });
        }
        URL.revokeObjectURL(objectUrl);
        toast.error(err?.data?.message || "Failed to send voice message.");
      }
    },
    [
      appendMessage,
      conversationId,
      flushMarkAsRead,
      messagesById,
      removeMessage,
      replaceMessage,
      replyTo,
      requestScrollToBottom,
      retryLoadConversation,
      sendMessage,
    ],
  );

  const handleRetryFailed = useCallback(
    (failedMsg: any) => {
      if (failedMsg?._retryVoiceBlob) {
        removeMessage(failedMsg.id);
        void handleSendVoice(failedMsg._retryVoiceBlob, failedMsg._retryReplyId ?? null);
        return;
      }
      if (failedMsg?._retryPayload) {
        const { content, file, replyToId } = failedMsg._retryPayload;
        removeMessage(failedMsg.id);
        void sendSinglePayload(content || "", file || null, replyToId ?? null);
      }
    },
    [handleSendVoice, removeMessage, sendSinglePayload],
  );

  const handleReact = useCallback(
    async (messageId: number, emoji: string) => {
      if (!conversationId) return;
      try {
        const res = await reactMessage({
          messageId,
          conversationId,
          data: { reaction: emoji },
        }).unwrap();
        if (res?.reactions) {
          updateMessageReactions(messageId, res.reactions, res?.my_reaction ?? null);
        }
      } catch (err) {
        console.error("Failed to react", err);
        toast.error("Could not update reaction.");
      }
    },
    [conversationId, reactMessage, updateMessageReactions],
  );

  const handleConfirmDelete = async () => {
    if (!pendingDeleteMsg || !conversationId) return;
    const id = pendingDeleteMsg.id;
    setIsDeletingMsg(true);
    try {
      await deleteMessage({ messageId: id, conversationId }).unwrap();
      removeMessage(id);
      if (replyTo?.id === id) setReplyTo(null);
      setPendingDeleteMsg(null);
      toast.success("Message deleted.");
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not delete message.");
    } finally {
      setIsDeletingMsg(false);
    }
  };

  const dropFilesRef = useRef<((files: File[]) => void) | null>(null);
  const handleFilesDropped = useCallback((files: File[]) => {
    dropFilesRef.current?.(files);
  }, []);
  const { isDraggingFiles, dropHandlers } = useChatFileDrop({
    disabled:
      Boolean(isModalBlocked) ||
      !conversationId ||
      Boolean(isStarting) ||
      Boolean(isInitialLoading),
    onFilesDropped: handleFilesDropped,
  });

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden rounded-xl border border-gray-200">
          <DialogHeader className="p-4 pr-10 border-b border-gray-100 flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-sm overflow-hidden shrink-0 border border-gray-200">
                <Image
                  src={industryData?.logo || emptyImage}
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                  alt={industryData?.name || "Company"}
                />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-semibold text-headerColor truncate">
                  {industryData?.name || "Industry"}
                </DialogTitle>
                <p className="text-xs text-descriptionColor truncate">
                  {isOtherUserTyping
                    ? "Typing..."
                    : industryData?.tagline || industryData?.industry || "Company Inbox"}
                </p>
              </div>
            </div>

            {ownerId && conversationId && (
              <SafetyMenuDialog
                targetUserId={ownerId}
                targetName={industryData?.name || "this company"}
                isBlocked={isModalBlocked}
                blockedByMe={isModalBlockedByMe}
                industryConversationId={conversationId}
                onSafetyUpdated={() => void retryLoadConversation?.()}
              />
            )}
          </DialogHeader>

          {!conversationId || isStarting || isInitialLoading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-2 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-primaryColor" />
              <span className="text-xs">Connecting to company inbox…</span>
            </div>
          ) : (
            <div {...dropHandlers} className="relative flex flex-col h-[480px]">
              <FileDropOverlay active={isDraggingFiles} />
              <div className="relative flex-1 flex flex-col min-h-0">
                <div
                  ref={containerRef}
                  onScroll={handleScroll}
                  style={{ overflowAnchor: "none" }}
                  className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFB]"
                >
                  <div ref={contentRef} className="pb-1">
                    {isLoadingOlder && (
                      <div className="text-center text-xs text-gray-400 py-2">
                        Loading older messages…
                      </div>
                    )}

                    {chatMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                        <MessageSquare className="w-8 h-8 text-primaryColor/60 mb-2" />
                        <p className="text-sm font-medium text-headerColor">
                          Message {industryData?.name || "this Company"}
                        </p>
                        <p className="text-xs text-descriptionColor max-w-xs mt-1">
                          Send an inquiry, ask about open roles, or reach out to the industry team directly.
                        </p>
                      </div>
                    ) : (
                      chatMessages.map((msg: any, idx: number) => {
                        const prevMsg = idx > 0 ? chatMessages[idx - 1] : null;
                        const showDate =
                          !prevMsg || !isSameMessageDay(prevMsg.created_at, msg.created_at);
                        const dateLabel = showDate
                          ? formatMessageDateLabel(msg.created_at)
                          : "";
                        const showUnreadDivider =
                          firstUnreadMessageId !== null &&
                          Number(msg.id) === Number(firstUnreadMessageId);
                        const isGrouped =
                          !showDate &&
                          !showUnreadDivider &&
                          shouldGroupWithPrevious(prevMsg, msg);

                        return (
                          <div
                            key={msg.id}
                            className={`space-y-3 ${idx === 0 ? "" : isGrouped ? "mt-1.5" : "mt-4"}`}
                          >
                            {dateLabel && (
                              <div className="flex justify-center my-2">
                                <span className="px-3 py-0.5 rounded-full bg-white/95 border border-gray-200/75 shadow-[0_1px_2px_rgba(0,0,0,0.03)] text-[11px] font-medium text-gray-500">
                                  {dateLabel}
                                </span>
                              </div>
                            )}
                            {showUnreadDivider && (
                              <UnreadMessagesDivider
                                count={unreadDividerCount > 0 ? unreadDividerCount : undefined}
                              />
                            )}
                            <MessageBubble
                              msg={msg}
                              highlighted={
                                highlightedId !== null &&
                                Number(highlightedId) === Number(msg.id)
                              }
                              canInteract={!isModalBlocked}
                              isIndustry
                              currentUserId={currentUserId}
                              otherUserName={industryData?.name || "Company"}
                              otherUserAvatar={industryData?.logo}
                              myAvatar={profileData?.user?.profile_image_url}
                              onReact={handleReact}
                              onReply={(targetMsg) => setReplyTo(targetMsg)}
                              onRequestDelete={(targetMsg) => setPendingDeleteMsg(targetMsg)}
                              onViewFile={(url) =>
                                window.open(url, "_blank", "noopener,noreferrer")
                              }
                              onPreviewImage={(target) => setPreviewImage(target)}
                              onContextMenu={handleMessageContextMenu(msg)}
                              onOpenMenuAt={(x, y) => openContextMenuAt(msg, x, y)}
                              onJumpToReply={jumpToMessage}
                              getReplyText={getReplyText}
                              getReplyTarget={getReplyTarget}
                              onRetryFailed={handleRetryFailed}
                              onDiscardFailed={(id) => removeMessage(id)}
                            />
                            {lastSeenMineId !== null &&
                              Number(msg.id) === lastSeenMineId && (
                                <SeenAvatar
                                  name={industryData?.name || "Company"}
                                  src={industryData?.logo}
                                />
                              )}
                          </div>
                        );
                      })
                    )}

                    {isOtherUserTyping && <TypingIndicator />}
                  </div>
                </div>

                <NewMessagePill
                  count={newIncomingCount}
                  onClick={() => {
                    setShowScrollBottomBtn(false);
                    void flushMarkAsRead(true);
                    // Bring the first unread message into view, with its divider on top.
                    const container = containerRef.current;
                    const first =
                      firstUnreadMessageId !== null
                        ? document.getElementById(`message-${firstUnreadMessageId}`)
                        : null;
                    if (container && first) {
                      const prev = first.previousElementSibling as HTMLElement | null;
                      const target =
                        prev?.getAttribute("role") === "separator" ? prev : first;
                      const top =
                        target.getBoundingClientRect().top -
                        container.getBoundingClientRect().top +
                        container.scrollTop -
                        12;
                      if (top < container.scrollHeight - container.clientHeight - 4) {
                        container.scrollTo({ top, behavior: "smooth" });
                        return;
                      }
                    }
                    scrollToBottom(true);
                  }}
                />

                <ScrollToBottomButton
                  visible={showScrollBottomBtn && newIncomingCount <= 0}
                  onClick={() => {
                    scrollToBottom(true);
                    setShowScrollBottomBtn(false);
                    void flushMarkAsRead();
                  }}
                />
              </div>

              <MessageInputBar
                onSendText={handleSendText}
                onSendVoice={handleSendVoice}
                onTyping={whisperTyping}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                isConnected={{ is_connected: true }}
                isBlocked={isModalBlocked}
                blockedByMe={isModalBlockedByMe}
                isConversationLoading={false}
                isConversationError={false}
                onRetryLoadConversation={() => {}}
                addFilesRef={dropFilesRef}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {contextMenu && (
        <MessageContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          canReact={!isModalBlocked}
          myReaction={
            messagesById.get(Number(contextMenu.msg?.id))?.my_reaction ??
            contextMenu.msg?.my_reaction
          }
          canReply={!isModalBlocked}
          canCopy={Boolean(contextMenu.msg?.message)}
          canDelete={Boolean(contextMenu.msg.is_mine)}
          canReport={
            !contextMenu.msg?.is_mine && Number(contextMenu.msg?.id) > 0
          }
          onClose={() => setContextMenu(null)}
          onReact={(emoji) => {
            void handleReact(contextMenu.msg.id, emoji);
            setContextMenu(null);
          }}
          onReply={() => {
            setReplyTo(contextMenu.msg);
            setContextMenu(null);
          }}
          onCopy={() => void handleMenuCopy()}
          onDelete={() => {
            setPendingDeleteMsg(contextMenu.msg);
            setContextMenu(null);
          }}
          onReport={() => {
            setReportTargetMsg(contextMenu.msg);
            setContextMenu(null);
          }}
        />
      )}

      {reportTargetMsg && (
        <ReportDialog
          open={Boolean(reportTargetMsg)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setReportTargetMsg(null);
          }}
          reportableType="industry_message"
          reportableId={reportTargetMsg.id}
          targetTitle={
            industryData?.name
              ? `Message from ${industryData.name}`
              : "Company Chat Message"
          }
          targetSubtitle={
            reportTargetMsg?.message
              ? String(reportTargetMsg.message).slice(0, 100)
              : reportTargetMsg?.file_name || "Attachment message"
          }
          ownerName={industryData?.name || "this company"}
          canBlockOwner={Boolean(ownerId && !isModalBlockedByMe)}
          industryConversationId={Number(conversationId) || null}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteMsg)}
        title="Delete message?"
        description="This message will be permanently removed from this conversation."
        confirmLabel="Delete"
        destructive
        isLoading={isDeletingMsg}
        onCancel={() => setPendingDeleteMsg(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ImageLightboxModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </>
  );
}

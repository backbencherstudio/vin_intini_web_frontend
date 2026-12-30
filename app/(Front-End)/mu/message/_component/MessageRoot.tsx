"use client";

import ReportDialog from "@/components/reusable/ReportDialog";
import { Skeleton } from "@/components/ui/skeleton";
import baseApiSlice from "@/feature/slice/baseApi";
import {
  useDeleteMessageMutation,
  useReactForeMessageMutation,
  useSendMessageMutation,
} from "@/feature/slice/message/messageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { useBlockStatusSync } from "@/lib/userChannel";
import { MessageSquare } from "lucide-react";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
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
import { useDispatch } from "react-redux";
import MessageBubble, {
  getMessagePreview,
  shouldGroupWithPrevious,
} from "./MessageBubble";
import MessageContextMenu from "./MessageContextMenu";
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
} from "./MessagingModals";
import MessageInputBar from "./MessageInputBar";
import MessageSectionHeader from "./MessageSectionHeader";
import TypingIndicator from "./TypingIndicator";
import { FileDropOverlay, useChatFileDrop } from "./useChatFileDrop";
import { useConversationEcho } from "./useConversationEcho";
import { useConversationMessages } from "./useConversationMessages";
import { useMessageScroller } from "./useMessageScroller";
import { useReplyJump } from "./useReplyJump";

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

function MessageRoot() {
  const dispatch = useDispatch();
  const params = useParams();
  const conversationId = params?.id as string;
  const { data: profileData } = useGetUserProfileQuery("profile");
  const currentUserId = profileData?.user?.id;

  const [sendMessage] = useSendMessageMutation();
  const [reactForeMessage] = useReactForeMessageMutation();
  const [deleteMessage] = useDeleteMessageMutation();
  const prefetchedCursorRef = useRef<string | null>(null);
  const optimisticIdRef = useRef(0);

  const [replyTo, setReplyTo] = useState<any>(null);
  const [pendingDeleteMsg, setPendingDeleteMsg] = useState<any>(null);
  const [reportTargetMsg, setReportTargetMsg] = useState<any>(null);
  const [isDeletingMsg, setIsDeletingMsg] = useState(false);
  const [previewImage, setPreviewImage] = useState<PreviewImageTarget | null>(null);
  const [newIncomingCount, setNewIncomingCount] = useState(0);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);
  const newIncomingCountRef = useRef(0);
  // The "N unread messages" divider. It stays after the chat is marked read, so the member
  // still sees where the new messages start; it goes when they send or switch conversation.
  const [firstUnreadMessageId, setFirstUnreadMessageId] = useState<number | null>(null);
  const [unreadDividerCount, setUnreadDividerCount] = useState(0);
  const hasPendingServerUnreadRef = useRef(false);
  const markReadInFlightRef = useRef(false);
  const activeConvIdRef = useRef(conversationId);

  useEffect(() => {
    newIncomingCountRef.current = newIncomingCount;
  }, [newIncomingCount]);

  useEffect(() => {
    activeConvIdRef.current = conversationId;
  }, [conversationId]);
  const [contextMenu, setContextMenu] = useState<{
    msg: any;
    x: number;
    y: number;
  } | null>(null);

  const {
    containerRef,
    contentRef,
    isNearBottom,
    scrollToBottom,
    requestScrollToBottom,
    onLayoutCommit,
    resetScrollState,
    updatePinnedState,
    captureScrollSnapshot,
  } = useMessageScroller();

  const handleInitialLoad = useCallback(() => {
    requestScrollToBottom(false);
  }, [requestScrollToBottom]);

  const {
    conversation,
    chatMessages,
    isInitialLoading,
    isConversationError,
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
  } = useConversationMessages(conversationId, handleInitialLoad);

  const isBlocked = Boolean(conversation?.other_user?.is_blocked);

  useBlockStatusSync(
    currentUserId,
    conversation?.other_user?.id,
    ({ isBlocked: nextBlocked, blockedByMe }) => {
      updateBlockStatus(nextBlocked, blockedByMe);
      if (nextBlocked) {
        setReplyTo(null);
        setContextMenu(null);
      }
      void retryLoadConversation?.();
    },
  );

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
    setNewIncomingCount(0);
    setShowScrollBottomBtn(false);
    setFirstUnreadMessageId(null);
    setUnreadDividerCount(0);
    hasPendingServerUnreadRef.current = false;
    prefetchedCursorRef.current = null;
    resetScrollState();
  }, [conversationId, resetScrollState]);

  const serverUnreadCount = Number(conversation?.unread_count ?? 0);
  // The newest message of mine the other member has seen: their photo sits under it.
  const lastSeenMineId = useMemo(() => {
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      const m: any = chatMessages[i];
      if (!m?.is_mine || Number(m?.id) <= 0) continue;
      if (m?.is_seen) return Number(m.id);
    }
    return null;
  }, [chatMessages]);
  // Read by the effect below without re-running it on every new message.
  const chatMessagesRef = useRef<any[]>([]);
  useEffect(() => {
    chatMessagesRef.current = chatMessages;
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

    if (isVisible && isNearBottom(120)) {
      void flushMarkAsRead(true);
    } else {
      setNewIncomingCount((prev) => Math.max(prev, serverUnreadCount));
    }
  }, [conversationId, isInitialLoading, serverUnreadCount, isNearBottom, flushMarkAsRead]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && isNearBottom(80)) {
        void flushMarkAsRead();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, [flushMarkAsRead, isNearBottom]);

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

  const messagesById = useMemo(() => {
    const map = new Map<number, any>();
    chatMessages.forEach((m: any) => map.set(Number(m.id), m));
    return map;
  }, [chatMessages]);

  const getReplyText = useCallback(
    (replyId: any) => {
      const found = messagesById.get(Number(replyId));
      return found ? getMessagePreview(found) : "Original message";
    },
    [messagesById],
  );

  const getReplyTarget = useCallback(
    (replyId: any) => messagesById.get(Number(replyId)) ?? null,
    [messagesById],
  );

  const openContextMenuAt = useCallback(
    (msg: any, x: number, y: number) => {
      if (
        Number(msg?.id) < 0 ||
        msg?.send_status === "sending" ||
        msg?.send_status === "failed" ||
        (isBlocked && !msg?.is_mine)
      ) {
        return;
      }
      setContextMenu({ msg, x, y });
    },
    [isBlocked],
  );

  const handleMessageContextMenu = useCallback(
    (msg: any) => (e: MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      openContextMenuAt(msg, e.clientX, e.clientY);
    },
    [openContextMenuAt],
  );

  const handleCloseContextMenu = useCallback(() => setContextMenu(null), []);

  const handleMenuReply = useCallback(() => {
    if (!contextMenu) return;
    setReplyTo(contextMenu.msg);
    setContextMenu(null);
  }, [contextMenu]);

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

  const handleMenuDelete = useCallback(() => {
    if (!contextMenu) return;
    setPendingDeleteMsg(contextMenu.msg);
    setContextMenu(null);
  }, [contextMenu]);

  const handleConfirmDeleteMessage = useCallback(async () => {
    if (!pendingDeleteMsg) return;
    const id = pendingDeleteMsg.id;
    setIsDeletingMsg(true);
    try {
      await deleteMessage({
        messageId: id,
        conversationId,
      }).unwrap();
      removeMessage(id);
      if (replyTo?.id === id) setReplyTo(null);
      setPendingDeleteMsg(null);
      toast.success("Message deleted.");
    } catch (error: any) {
      console.error("Failed to delete message", error);
      toast.error(error?.data?.message || "Could not delete the message. Please try again.");
    } finally {
      setIsDeletingMsg(false);
    }
  }, [conversationId, deleteMessage, pendingDeleteMsg, removeMessage, replyTo]);

  const handleIncomingMessage = useCallback(
    async (data: any) => {
      const newMsg = data?.message?.id ? data.message : data;

      if (
        !newMsg?.id ||
        newMsg.is_mine ||
        Number(newMsg.sender_id) === Number(currentUserId)
      ) {
        return;
      }

      const atBottom = isNearBottom(120);
      const isVisible =
        typeof document === "undefined" || document.visibilityState === "visible";

      appendMessage(newMsg);

      if (atBottom && isVisible) {
        requestScrollToBottom(false);
        setNewIncomingCount(0);
        hasPendingServerUnreadRef.current = false;
        try {
          await markConversationRead(newMsg.conversation_id);
        } catch (error: any) {
          console.log(
            error?.message,
            "error occurs while marking message as read",
          );
        }
      } else {
        hasPendingServerUnreadRef.current = true;
        // Once the earlier new messages were read, a new batch starts its own
        // divider instead of growing the old one.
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
        dispatch(baseApiSlice.util.invalidateTags(["conversationList"]));
      }
    },
    [
      appendMessage,
      currentUserId,
      dispatch,
      isNearBottom,
      markConversationRead,
      requestScrollToBottom,
    ],
  );

  const handleReactionChanged = useCallback(
    (data: any) => {
      const { message_id, reactions } = data || {};
      if (!message_id || !reactions) return;
      updateMessageReactions(message_id, reactions);
    },
    [updateMessageReactions],
  );

  const handleMessageDeleted = useCallback(
    (data: any) => {
      if (Number(data?.conversation_id) !== Number(conversationId)) return;
      if (data?.message_id) {
        removeMessage(Number(data.message_id));
        dispatch(baseApiSlice.util.invalidateTags(["conversationList"]));
      }
    },
    [conversationId, dispatch, removeMessage],
  );

  const latestMessageIdRef = useRef(0);
  useEffect(() => {
    latestMessageIdRef.current = chatMessages.reduce(
      (latestId, message) => Math.max(latestId, Number(message.id) || 0),
      0,
    );
  }, [chatMessages]);
  const handleConnectionRestored = useCallback(() => {
    if (latestMessageIdRef.current > 0) {
      return syncMessagesAfter(latestMessageIdRef.current);
    }
  }, [syncMessagesAfter]);

  const handleConversationRead = useCallback(
    (data: any) => {
      if (
        Number(data?.reader_id) !== Number(currentUserId) &&
        data?.last_read_message_id
      ) {
        markMessagesSeenUpTo(Number(data.last_read_message_id));
      }
    },
    [currentUserId, markMessagesSeenUpTo],
  );

  const { isOtherUserTyping, whisperTyping, connectionState } = useConversationEcho({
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
  }, [isOtherUserTyping, containerRef, scrollToBottom]);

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
    if (activeConvIdRef.current !== fetchConvId) {
      return;
    }
    if (!res?.data?.length) {
      prefetchedCursorRef.current = null;
      return;
    }

    captureScrollSnapshot(container);
    prependOlderMessages(res.data);
  };

  const sendSinglePayload = useCallback(
    async (
      content: string,
      file: File | null,
      targetReply: any,
      existingTempId?: number,
      existingOptimistic?: any,
    ): Promise<void> => {
      if (!conversationId) return;

      const tempId = existingTempId ?? --optimisticIdRef.current;
      const messageType = getMessageType(file);
      const objectUrl =
        existingOptimistic?.file_url ?? (file ? URL.createObjectURL(file) : null);
      const optimisticMessage = existingOptimistic ?? {
        id: tempId,
        send_status: "sending",
        conversation_id: Number(conversationId),
        sender_id: currentUserId,
        is_mine: true,
        type: messageType,
        message: content || null,
        file_url: objectUrl,
        file_name: file?.name ?? null,
        file_size: file?.size ?? null,
        file_extension: file ? file.name.split(".").pop() : null,
        file_category: getFileCategory(file),
        duration: null,
        reply_to_id: targetReply?.id ?? null,
        reply_to: targetReply
          ? {
              id: targetReply.id,
              sender_id: targetReply.sender_id,
              message: targetReply.message,
              type: targetReply.type,
              file_url: targetReply.file_url,
              file_name: targetReply.file_name,
              file_category: targetReply.file_category,
              is_mine: targetReply.is_mine,
            }
          : null,
        reactions: [],
        created_at: new Date().toISOString(),
        _retryPayload: { content, file, replyToId: targetReply?.id ?? null },
      };

      if (!existingTempId) {
        requestScrollToBottom(false);
        appendMessage(optimisticMessage);
      }

      const formData = new FormData();
      formData.append("type", messageType);
      formData.append("message", content);
      if (file) formData.append("file", file);
      if (targetReply?.id != null) {
        formData.append("reply_to_id", String(targetReply.id));
      }

      try {
        const response: any = await sendMessage({ conversationId, data: formData }).unwrap();
        const serverMsg = response?.data || response?.message;
        if (!serverMsg?.id) throw new Error("Message response did not include an id.");
        replaceMessage(tempId, { ...serverMsg, is_mine: true });
      } catch (error: any) {
        console.error("Failed to send message", error);
        if (error?.status === 403) {
          removeMessage(tempId);
          void retryLoadConversation?.();
        } else {
          replaceMessage(tempId, {
            ...optimisticMessage,
            file_url: null,
            send_status: "failed",
          });
        }
        toast.error(error?.data?.message || "Message failed to send. Please try again.");
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    },
    [
      appendMessage,
      conversationId,
      currentUserId,
      removeMessage,
      replaceMessage,
      requestScrollToBottom,
      retryLoadConversation,
      sendMessage,
    ],
  );

  const handleSendText = useCallback(
    (content: string, files: File[]): Promise<boolean> => {
      if (!conversationId) return Promise.resolve(false);
      const targetReply = replyTo;
      setReplyTo(null);
      setFirstUnreadMessageId(null);
      setUnreadDividerCount(0);

      if (files.length === 0) {
        void sendSinglePayload(content, null, targetReply);
        return Promise.resolve(true);
      }

      const queued = files.map((file, idx) => {
        const tempId = --optimisticIdRef.current;
        const caption = idx === 0 ? content : "";
        const itemReply = idx === 0 ? targetReply : null;
        const objectUrl = URL.createObjectURL(file);
        const optimisticMessage = {
          id: tempId,
          send_status: "sending",
          conversation_id: Number(conversationId),
          sender_id: currentUserId,
          is_mine: true,
          type: getMessageType(file),
          message: caption || null,
          file_url: objectUrl,
          file_name: file.name,
          file_size: file.size,
          file_extension: file.name.split(".").pop() ?? null,
          file_category: getFileCategory(file),
          duration: null,
          reply_to_id: itemReply?.id ?? null,
          reply_to: itemReply
            ? {
                id: itemReply.id,
                sender_id: itemReply.sender_id,
                message: itemReply.message,
                type: itemReply.type,
                file_url: itemReply.file_url,
                file_name: itemReply.file_name,
                file_category: itemReply.file_category,
                is_mine: itemReply.is_mine,
              }
            : null,
          reactions: [],
          created_at: new Date().toISOString(),
          _retryPayload: { content: caption, file, replyToId: itemReply?.id ?? null },
        };
        return { tempId, caption, file, itemReply, optimisticMessage };
      });

      requestScrollToBottom(false);
      if (hasPendingServerUnreadRef.current) {
        void flushMarkAsRead(true);
      }
      for (const item of queued) {
        appendMessage(item.optimisticMessage);
      }

      void (async () => {
        for (const item of queued) {
          await sendSinglePayload(
            item.caption,
            item.file,
            item.itemReply,
            item.tempId,
            item.optimisticMessage,
          );
        }
      })();

      return Promise.resolve(true);
    },
    [
      appendMessage,
      conversationId,
      currentUserId,
      flushMarkAsRead,
      replyTo,
      requestScrollToBottom,
      sendSinglePayload,
    ],
  );

  const handleSendVoice = useCallback(
    (blob: Blob, overrideReply?: any) => {
      if (!conversationId) return;

      const targetReply = overrideReply === undefined ? replyTo : overrideReply;
      if (overrideReply === undefined) {
        setReplyTo(null);
      }

      const tempId = --optimisticIdRef.current;
      const objectUrl = URL.createObjectURL(blob);

      const optimisticMessage = {
        id: tempId,
        send_status: "sending",
        conversation_id: Number(conversationId),
        sender_id: currentUserId,
        is_mine: true,
        type: "voice",
        message: null,
        file_url: objectUrl,
        file_name: "voice-message.mp3",
        file_size: blob.size,
        file_extension: "mp3",
        file_category: "audio",
        duration: null,
        reply_to_id: targetReply?.id ?? null,
        reply_to: targetReply
          ? {
              id: targetReply.id,
              sender_id: targetReply.sender_id,
              message: targetReply.message,
              type: targetReply.type,
              file_url: targetReply.file_url,
              file_name: targetReply.file_name,
              file_category: targetReply.file_category,
              is_mine: targetReply.is_mine,
            }
          : null,
        reactions: [],
        created_at: new Date().toISOString(),
        _retryVoiceBlob: blob,
        _retryReply: targetReply ?? null,
      };
      requestScrollToBottom(false);
      setFirstUnreadMessageId(null);
      setUnreadDividerCount(0);
      if (hasPendingServerUnreadRef.current) {
        void flushMarkAsRead(true);
      }
      appendMessage(optimisticMessage);

      const formData = new FormData();
      formData.append("type", "voice");
      formData.append("message", "");
      formData.append("file", blob, "voice-message.mp3");
      if (targetReply?.id != null) {
        formData.append("reply_to_id", String(targetReply.id));
      }

      void sendMessage({
          conversationId,
          data: formData,
        })
        .unwrap()
        .then((response: any) => {
          const serverMsg = response?.data || response?.message;
          if (!serverMsg?.id) throw new Error("Message response did not include an id.");
          replaceMessage(tempId, { ...serverMsg, is_mine: true });
          URL.revokeObjectURL(objectUrl);
        })
        .catch((error: any) => {
          console.error("Failed to send voice message", error);
          if (error?.status === 403) {
            removeMessage(tempId);
            void retryLoadConversation?.();
          } else {
            replaceMessage(tempId, {
              ...optimisticMessage,
              file_url: null,
              send_status: "failed",
            });
          }
          URL.revokeObjectURL(objectUrl);
          toast.error(error?.data?.message || "Voice message failed to send. Please try again.");
        });
    },
    [
      appendMessage,
      conversationId,
      currentUserId,
      flushMarkAsRead,
      removeMessage,
      replaceMessage,
      replyTo,
      retryLoadConversation,
      requestScrollToBottom,
      sendMessage,
    ],
  );

  const handleReactMessage = useCallback(
    async (messageId: number, emoji: string) => {
      try {
        const res = await reactForeMessage({
          messageId,
          conversationId,
          data: { reaction: emoji },
        }).unwrap();
        if (res?.reactions) {
          updateMessageReactions(messageId, res.reactions, res?.my_reaction ?? null);
        }
      } catch (error) {
        console.error("Failed to react to message", error);
        toast.error("Could not add the reaction. Please try again.");
      }
    },
    [conversationId, reactForeMessage, updateMessageReactions],
  );

  const handleRetryFailed = useCallback(
    (failedMsg: any) => {
      if (failedMsg?._retryVoiceBlob) {
        removeMessage(failedMsg.id);
        handleSendVoice(failedMsg._retryVoiceBlob, failedMsg._retryReply ?? null);
        return;
      }
      if (failedMsg?._retryPayload) {
        const { content, file, replyToId } = failedMsg._retryPayload;
        const targetReply = replyToId
          ? (messagesById.get(Number(replyToId)) ?? failedMsg.reply_to ?? { id: replyToId })
          : null;
        removeMessage(failedMsg.id);
        void sendSinglePayload(content || "", file || null, targetReply);
      }
    },
    [handleSendVoice, messagesById, removeMessage, sendSinglePayload],
  );

  const handleViewFile = useCallback((url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const dropFilesRef = useRef<((files: File[]) => void) | null>(null);
  const handleFilesDropped = useCallback((files: File[]) => {
    dropFilesRef.current?.(files);
  }, []);
  const { isDraggingFiles, dropHandlers } = useChatFileDrop({
    disabled:
      Boolean(conversation?.other_user?.is_blocked) ||
      !Boolean(
        conversation?.other_user?.can_message ??
          conversation?.other_user?.is_connected,
      ) ||
      isInitialLoading ||
      isConversationError,
    onFilesDropped: handleFilesDropped,
  });

  return (
    <div className="w-full max-w-full min-w-0 h-full">
      <div className="h-full w-full max-w-full min-w-0 bg-white">
        <div
          {...dropHandlers}
          className="relative w-full max-w-full min-w-0 flex flex-col h-[calc(100dvh-92px)] min-h-[220px] md:h-[calc(100dvh-148px)] md:min-h-[480px] md:max-h-[720px] overflow-hidden bg-white"
        >
          <FileDropOverlay active={isDraggingFiles} />
          <div className="shrink-0">
            {isInitialLoading ? (
              <div className="flex items-center p-3 gap-3 rounded-xl">
                <Skeleton className="h-10 w-10" />
                <div>
                  <Skeleton className="h-4 w-32 mt-2" />
                  <Skeleton className="h-3 w-20 mt-1" />
                </div>
              </div>
            ) : (
              <MessageSectionHeader
                conversationList={conversation}
                conversationId={conversationId}
                isOtherUserTyping={isOtherUserTyping}
                connectionState={connectionState}
                onSafetyUpdated={() => void retryLoadConversation?.()}
              />
            )}
          </div>

          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              ref={containerRef}
              onScroll={handleScroll}
              style={{ overflowAnchor: "none" }}
              className="flex-1 min-h-0 border-t border-gray-100 bg-[#F8FAFB] overflow-y-auto overflow-x-hidden custom-scrollbar px-2.5 sm:px-3 py-4! md:p-6! overscroll-contain"
            >
              <div ref={contentRef} className="pb-2">
                {isInitialLoading && (
                  <div className="space-y-3.5 py-2">
                    {/* Initial conversation loading placeholder. */}
                    <div className="flex items-end gap-2.5 justify-start">
                      <Skeleton className="w-8 h-8 rounded-full shrink-0 bg-gray-200" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-10 w-48 sm:w-64 rounded-2xl rounded-bl-xs bg-gray-200" />
                        <Skeleton className="h-2.5 w-12 ml-1 bg-gray-200" />
                      </div>
                    </div>
                  </div>
                )}

                {isLoadingOlder && (
                  <p className="text-center text-xs text-gray-400" role="status">
                    Loading older messages…
                  </p>
                )}

                {!isInitialLoading && !isConversationError && chatMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-10">
                    <MessageSquare className="w-8 h-8 text-primaryColor/50 mb-2" />
                    <p className="text-sm font-medium text-headerColor">
                      No messages yet
                    </p>
                    <p className="text-xs text-descriptionColor mt-1">
                      Say hello to {conversation?.other_user?.name || "start the conversation"}.
                    </p>
                  </div>
                )}

                {chatMessages.map((msg: any, idx: number) => {
                  const prevMsg = idx > 0 ? chatMessages[idx - 1] : null;
                  const showDate = !prevMsg || !isSameMessageDay(prevMsg.created_at, msg.created_at);
                  const dateLabel = showDate ? formatMessageDateLabel(msg.created_at) : "";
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
                        highlighted={highlightedId !== null && Number(highlightedId) === Number(msg.id)}
                        canInteract={!isBlocked}
                        currentUserId={currentUserId}
                        otherUserName={conversation?.other_user?.name}
                        otherUserAvatar={conversation?.other_user?.profile_image_url}
                        myAvatar={profileData?.user?.profile_image_url}
                        onReact={handleReactMessage}
                        onReply={(targetMsg) => setReplyTo(targetMsg)}
                        onRequestDelete={(targetMsg) => setPendingDeleteMsg(targetMsg)}
                        onViewFile={handleViewFile}
                        onPreviewImage={(target) => setPreviewImage(target)}
                        onContextMenu={handleMessageContextMenu(msg)}
                        onOpenMenuAt={(x, y) => openContextMenuAt(msg, x, y)}
                        onJumpToReply={jumpToMessage}
                        getReplyText={getReplyText}
                        getReplyTarget={getReplyTarget}
                        onRetryFailed={handleRetryFailed}
                        onDiscardFailed={(id) => removeMessage(id)}
                      />
                      {lastSeenMineId !== null && Number(msg.id) === lastSeenMineId && (
                        <SeenAvatar
                          name={conversation?.other_user?.name}
                          src={conversation?.other_user?.profile_image_url}
                        />
                      )}
                    </div>
                  );
                })}

                {isOtherUserTyping && <TypingIndicator />}
              </div>
            </div>

            <NewMessagePill
              count={newIncomingCount}
              onClick={() => {
                setShowScrollBottomBtn(false);
                void flushMarkAsRead(true);
                // Show where the new messages start (the divider near the top);
                // when they all fit on one screen, just go to the newest.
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
            isConnected={conversation?.other_user}
            isBlocked={Boolean(conversation?.other_user?.is_blocked)}
            blockedByMe={Boolean(conversation?.other_user?.blocked_by_me)}
            isConversationLoading={isInitialLoading}
            isConversationError={isConversationError}
            onRetryLoadConversation={() => void retryLoadConversation()}
            replyTo={replyTo}
            onTyping={whisperTyping}
            onCancelReply={() => setReplyTo(null)}
            onSendText={handleSendText}
            onSendVoice={handleSendVoice}
            addFilesRef={dropFilesRef}
          />
        </div>
      </div>

      {contextMenu && (
        <MessageContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          canReact={!isBlocked}
          canReply={!isBlocked}
          canCopy={Boolean(contextMenu.msg?.message)}
          canDelete={Boolean(contextMenu.msg.is_mine)}
          canReport={
            !contextMenu.msg?.is_mine && Number(contextMenu.msg?.id) > 0
          }
          onClose={handleCloseContextMenu}
          myReaction={
            messagesById.get(Number(contextMenu.msg.id))?.my_reaction ??
            contextMenu.msg?.my_reaction
          }
          onReact={(emoji) => {
            void handleReactMessage(contextMenu.msg.id, emoji);
            setContextMenu(null);
          }}
          onReply={handleMenuReply}
          onCopy={() => void handleMenuCopy()}
          onDelete={handleMenuDelete}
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
          reportableType="message"
          reportableId={reportTargetMsg.id}
          targetTitle={
            conversation?.other_user?.name
              ? `Message from ${conversation.other_user.name}`
              : "Direct Message"
          }
          targetSubtitle={
            reportTargetMsg?.message
              ? String(reportTargetMsg.message).slice(0, 100)
              : reportTargetMsg?.file_name || "Attachment message"
          }
          ownerName={conversation?.other_user?.name || "this user"}
          canBlockOwner={!conversation?.other_user?.blocked_by_me}
          conversationId={Number(conversationId) || null}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteMsg)}
        title="Delete message?"
        description="This message will be permanently removed from this conversation for everyone."
        confirmLabel="Delete"
        destructive
        isLoading={isDeletingMsg}
        onCancel={() => setPendingDeleteMsg(null)}
        onConfirm={() => void handleConfirmDeleteMessage()}
      />

      <ImageLightboxModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}

export default MessageRoot;

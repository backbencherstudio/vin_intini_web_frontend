"use client";

import MessageBubble from "@/app/(Front-End)/mu/message/_component/MessageBubble";
import {
  ConfirmDialog,
  ImageLightboxModal,
  type PreviewImageTarget,
} from "@/app/(Front-End)/mu/message/_component/MessagingModals";
import MessageInputBar from "@/app/(Front-End)/mu/message/_component/MessageInputBar";
import { useMessageScroller } from "@/app/(Front-End)/mu/message/_component/useMessageScroller";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useDeleteIndustryMessageMutation,
  useGetIndustryConversationMessagesQuery,
  useMarkReadIndustryMessageMutation,
  useReactIndustryMessageMutation,
  useSendIndustryMessageMutation,
  useStartIndustryConversationWithIndustryMutation,
} from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { useBlockStatusSync } from "@/lib/userChannel";
import emptyImage from "@/public/empty_user.jpg";
import { Loader2, MessageSquare } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useIndustryConversationEcho } from "../../industry-message/_component/useIndustryConversationEcho";

interface IndustryMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  industryId: number | string;
  industryData: any;
  initialConversationId?: number | string | null;
}

export default function IndustryMessageModal({
  isOpen,
  onClose,
  industryId,
  industryData,
  initialConversationId = null,
}: IndustryMessageModalProps) {
  const [conversationId, setConversationId] = useState<number | string | null>(
    initialConversationId,
  );
  const [startConversation, { isLoading: isStarting }] =
    useStartIndustryConversationWithIndustryMutation();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const [sendMessage] = useSendIndustryMessageMutation();
  const [reactMessage] = useReactIndustryMessageMutation();
  const [deleteMessage] = useDeleteIndustryMessageMutation();
  const [markRead] = useMarkReadIndustryMessageMutation();

  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [pendingDeleteMsg, setPendingDeleteMsg] = useState<any>(null);
  const [isDeletingMsg, setIsDeletingMsg] = useState(false);
  const [previewImage, setPreviewImage] = useState<PreviewImageTarget | null>(null);
  const optimisticIdRef = useRef(0);
  const { containerRef, isNearBottom, scrollToBottom } = useMessageScroller();

  useEffect(() => {
    if (!isOpen || !industryId) {
      setConversationId(null);
      setChatMessages([]);
      return;
    }

    setChatMessages([]);
    if (initialConversationId) {
      setConversationId(initialConversationId);
      return;
    }

    setConversationId(null);
    let isMounted = true;
    startConversation(industryId)
      .unwrap()
      .then((res: any) => {
        if (isMounted && res?.data?.id) {
          setConversationId(res.data.id);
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
  const { data: messagesData, isLoading: isMessagesLoading, refetch } =
    useGetIndustryConversationMessagesQuery(conversationId!, {
      skip: !conversationId,
      refetchOnMountOrArgChange: true,
    });

  const [blockOverride, setBlockOverride] = useState<{
    isBlocked: boolean;
    blockedByMe: boolean;
  } | null>(null);

  useEffect(() => {
    setBlockOverride(null);
  }, [conversationId, messagesData?.industry?.is_blocked, messagesData?.industry?.blocked_by_me]);

  useBlockStatusSync(
    currentUserId,
    messagesData?.industry?.owner_id,
    ({ isBlocked: nextBlocked, blockedByMe: nextBlockedByMe }) => {
      setBlockOverride({ isBlocked: nextBlocked, blockedByMe: nextBlockedByMe });
      void refetch();
    },
  );

  const isModalBlocked = blockOverride
    ? blockOverride.isBlocked
    : Boolean(messagesData?.industry?.is_blocked);
  const isModalBlockedByMe = blockOverride
    ? blockOverride.blockedByMe
    : Boolean(messagesData?.industry?.blocked_by_me);

  useEffect(() => {
    if (messagesData?.data) {
      setChatMessages(messagesData.data);
      requestAnimationFrame(() => scrollToBottom(false));
      if (
        conversationId &&
        Number(messagesData?.unread_count ?? 0) > 0 &&
        (typeof document === "undefined" || document.visibilityState === "visible")
      ) {
        void markRead(conversationId).catch(() => {});
      }
    }
  }, [conversationId, markRead, messagesData?.data, messagesData?.unread_count, scrollToBottom]);

  const handleIncomingMessage = useCallback(
    async (data: any) => {
      const newMsg = data?.message?.id ? data.message : data;
      // Modal is always opened from user perspective; ignore echoes of user-sent messages
      if (!newMsg?.id || newMsg.is_mine || newMsg.sender_type === "user") return;
      const atBottom = isNearBottom(120);
      const isVisible =
        typeof document === "undefined" || document.visibilityState === "visible";

      setChatMessages((prev) =>
        prev.some((m) => Number(m.id) === Number(newMsg.id))
          ? prev
          : [...prev, { ...newMsg, is_mine: false }],
      );
      if (atBottom) {
        requestAnimationFrame(() => scrollToBottom());
      }
      if (conversationId && atBottom && isVisible) {
        try {
          await markRead(conversationId).unwrap();
        } catch {
          // ignore
        }
      }
    },
    [conversationId, isNearBottom, markRead, scrollToBottom],
  );

  const { whisperTyping } = useIndustryConversationEcho({
    conversationId: conversationId || "",
    onMessageSent: handleIncomingMessage,
    onMessageDeleted: (data: any) => {
      if (data?.message_id) {
        setChatMessages((prev) => prev.filter((m) => Number(m.id) !== Number(data.message_id)));
      }
    },
    onReactionChanged: (data: any) => {
      if (data?.message_id && data?.reactions) {
        setChatMessages((prev) =>
          prev.map((m) =>
            Number(m.id) === Number(data.message_id) ? { ...m, reactions: data.reactions } : m,
          ),
        );
      }
    },
    onConversationRead: (data: any) => {
      if (data?.reader_type !== "user" && data?.last_read_message_id) {
        const readId = Number(data.last_read_message_id);
        setChatMessages((prev) =>
          prev.map((m) =>
            m.is_mine && Number(m.id) > 0 && Number(m.id) <= readId
              ? { ...m, is_seen: true }
              : m,
          ),
        );
      }
    },
    onConnectionRestored: () => {},
  });

  const sendSinglePayload = useCallback(
    async (
      content: string,
      file: File | null,
      existingTempId?: number,
      existingOptimistic?: any,
    ): Promise<boolean> => {
      if (!conversationId) return false;
      const fileType = !file
        ? "text"
        : file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("video/")
            ? "video"
            : "file";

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
        reactions: [],
        created_at: new Date().toISOString(),
      };

      if (!existingTempId) {
        setChatMessages((prev) => [...prev, optimisticMsg]);
        requestAnimationFrame(() => scrollToBottom(true));
      }

      const formData = new FormData();
      formData.append("type", fileType);
      if (content) formData.append("message", content);
      if (file) formData.append("file", file);

      try {
        const res = await sendMessage({
          conversationId,
          data: formData,
        }).unwrap();
        setChatMessages((prev) => {
          const hasReal = prev.some((m) => Number(m.id) === Number(res.data?.id));
          if (hasReal) {
            return prev.filter((m) => m.id !== tempId);
          }
          return prev.map((m) => (m.id === tempId ? { ...res.data, is_mine: true } : m));
        });
        return true;
      } catch (err: any) {
        console.error("Failed to send message", err);
        setChatMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (err?.status === 403) void refetch();
        toast.error(err?.data?.message || "Failed to send message.");
        return false;
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    },
    [conversationId, refetch, scrollToBottom, sendMessage],
  );

  const handleSendText = useCallback(
    async (content: string, files: File[]): Promise<boolean> => {
      if (!conversationId) return false;
      if (files.length === 0) {
        return sendSinglePayload(content, null);
      }

      const queued = files.map((file, idx) => {
        const tempId = --optimisticIdRef.current;
        const caption = idx === 0 ? content : "";
        const fileType = file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("video/")
            ? "video"
            : "file";
        const objectUrl = URL.createObjectURL(file);
        const optimisticMsg = {
          id: tempId,
          send_status: "sending",
          conversation_id: Number(conversationId),
          is_mine: true,
          type: fileType,
          message: caption || null,
          file_url: objectUrl,
          file_name: file.name,
          file_size: file.size,
          reactions: [],
          created_at: new Date().toISOString(),
        };
        return { tempId, caption, file, optimisticMsg };
      });

      setChatMessages((prev) => [...prev, ...queued.map((q) => q.optimisticMsg)]);
      requestAnimationFrame(() => scrollToBottom(true));

      void (async () => {
        for (const item of queued) {
          await sendSinglePayload(item.caption, item.file, item.tempId, item.optimisticMsg);
        }
      })();

      return true;
    },
    [conversationId, scrollToBottom, sendSinglePayload],
  );

  const handleSendVoice = useCallback(
    async (blob: Blob) => {
      if (!conversationId) return;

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
        reactions: [],
        created_at: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, optimisticMsg]);
      requestAnimationFrame(() => scrollToBottom(true));

      const formData = new FormData();
      formData.append("type", "voice");
      formData.append("file", blob, "voice.mp3");

      try {
        const res = await sendMessage({
          conversationId,
          data: formData,
        }).unwrap();
        setChatMessages((prev) => {
          const hasReal = prev.some((m) => Number(m.id) === Number(res.data?.id));
          if (hasReal) {
            return prev.filter((m) => m.id !== tempId);
          }
          return prev.map((m) => (m.id === tempId ? { ...res.data, is_mine: true } : m));
        });
        URL.revokeObjectURL(objectUrl);
      } catch (err) {
        console.error("Failed to send voice message", err);
        setChatMessages((prev) => prev.filter((m) => m.id !== tempId));
        URL.revokeObjectURL(objectUrl);
        toast.error("Failed to send voice message.");
      }
    },
    [conversationId, scrollToBottom, sendMessage],
  );

  const handleReact = useCallback(
    async (messageId: number, emoji: string) => {
      if (!conversationId) return;
      try {
        await reactMessage({
          messageId,
          conversationId,
          data: { reaction: emoji },
        }).unwrap();
      } catch (err) {
        console.error("Failed to react", err);
      }
    },
    [conversationId, reactMessage],
  );

  const handleConfirmDelete = async () => {
    if (!pendingDeleteMsg || !conversationId) return;
    const id = pendingDeleteMsg.id;
    setIsDeletingMsg(true);
    try {
      await deleteMessage({ messageId: id, conversationId }).unwrap();
      setChatMessages((prev) => prev.filter((m) => Number(m.id) !== Number(id)));
      setPendingDeleteMsg(null);
      toast.success("Message deleted.");
    } catch (err: any) {
      toast.error(err?.data?.message || "Could not delete message.");
    } finally {
      setIsDeletingMsg(false);
    }
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden rounded-xl border border-gray-200">
        <DialogHeader className="p-4 border-b border-gray-100 flex flex-row items-center justify-between space-y-0">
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
                {industryData?.tagline || industryData?.industry || "Company Inbox"}
              </p>
            </div>
          </div>
        </DialogHeader>

        {!conversationId || isStarting || isMessagesLoading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-2 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-primaryColor" />
            <span className="text-xs">Connecting to company inbox…</span>
          </div>
        ) : (
          <div className="flex flex-col h-[480px]">
            <div
              ref={containerRef}
              style={{ overflowAnchor: "none" }}
              className="flex-1 overflow-y-auto p-4 space-y-3"
            >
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
                chatMessages.map((msg: any) => (
                  <MessageBubble
                    key={msg.id}
                    msg={msg}
                    canInteract={!isModalBlocked}
                    isIndustry
                    currentUserId={currentUserId}
                    otherUserName={industryData?.name || "Company"}
                    onReact={handleReact}
                    onRequestDelete={(targetMsg) => setPendingDeleteMsg(targetMsg)}
                    onViewFile={(url) => window.open(url, "_blank", "noopener,noreferrer")}
                    onPreviewImage={(target) => setPreviewImage(target)}
                  />
                ))
              )}
            </div>

            <MessageInputBar
              onSendText={handleSendText}
              onSendVoice={handleSendVoice}
              onTyping={whisperTyping}
              replyTo={null}
              onCancelReply={() => {}}
              isConnected={{ is_connected: true }}
              isBlocked={isModalBlocked}
              blockedByMe={isModalBlockedByMe}
              isConversationLoading={false}
              isConversationError={false}
              onRetryLoadConversation={() => {}}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>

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

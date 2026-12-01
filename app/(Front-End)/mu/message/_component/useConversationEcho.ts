"use client";

import echo from "@/lib/echo";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseConversationEchoArgs {
  conversationId: string;
  onMessageSent: (data: any) => void | Promise<void>;
  onMessageDeleted: (data: any) => void;
  onReactionChanged: (data: any) => void;
  onConversationRead?: (data: any) => void;
  onConnectionRestored: () => void | Promise<void>;
}

export function useConversationEcho({
  conversationId,
  onMessageSent,
  onMessageDeleted,
  onReactionChanged,
  onConversationRead,
  onConnectionRestored,
}: UseConversationEchoArgs) {
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [connectionState, setConnectionState] = useState<string>("connecting");
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingAtRef = useRef(0);

  useEffect(() => {
    if (!echo || !conversationId) {
      return;
    }

    const pusherConnection = (echo as any).connector?.pusher?.connection;
    const updateConnectionState = (state: { current: string; previous: string }) => {
      setConnectionState(state.current);
      if (state.current === "connected" && state.previous !== "connected") {
        void onConnectionRestored();
      }
    };
    if (pusherConnection) {
      pusherConnection.bind("state_change", updateConnectionState);
      setConnectionState(pusherConnection.state);
    }

    const channelName = `conversation.${conversationId}`;
    const channel = echo.private(channelName);

    const handleMessageSent = async (data: any) => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setIsOtherUserTyping(false);
      await onMessageSent(data);
    };

    const handleTypingEvent = (payload?: any) => {
      if (payload?.typing === false) {
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        setIsOtherUserTyping(false);
        return;
      }
      setIsOtherUserTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        setIsOtherUserTyping(false);
      }, 2500);
    };

    const handleConversationRead = (data: any) => {
      onConversationRead?.(data);
    };

    channel.error(() => setConnectionState("subscription_error"));
    channel.listen(".MessageSent", handleMessageSent);
    channel.listen(".MessageDeleted", onMessageDeleted);
    channel.listen(".MessageReactionChanged", onReactionChanged);
    channel.listen(".ConversationRead", handleConversationRead);
    channel.listenForWhisper("typing", handleTypingEvent);

    return () => {
      pusherConnection?.unbind("state_change", updateConnectionState);
      channel.stopListening(".MessageSent", handleMessageSent);
      channel.stopListening(".MessageDeleted", onMessageDeleted);
      channel.stopListening(".MessageReactionChanged", onReactionChanged);
      channel.stopListening(".ConversationRead", handleConversationRead);
      channel.stopListeningForWhisper("typing", handleTypingEvent);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      echo?.leave(channelName);
    };
  }, [
    conversationId,
    onMessageSent,
    onMessageDeleted,
    onReactionChanged,
    onConversationRead,
    onConnectionRestored,
  ]);

  const whisperTyping = useCallback(
    (isTyping = true) => {
      if (!echo || !conversationId) return;
      if (!isTyping) {
        lastTypingAtRef.current = 0;
        echo.private(`conversation.${conversationId}`).whisper("typing", { typing: false });
        return;
      }
      const now = Date.now();
      if (now - lastTypingAtRef.current > 1000) {
        lastTypingAtRef.current = now;
        echo
          .private(`conversation.${conversationId}`)
          .whisper("typing", { typing: true });
      }
    },
    [conversationId],
  );

  return {
    isOtherUserTyping,
    whisperTyping,
    connectionState: !echo || !conversationId ? "unavailable" : connectionState,
  };
}

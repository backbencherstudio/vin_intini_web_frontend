"use client";

import echo from "@/lib/echo";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseIndustryConversationEchoArgs {
  conversationId: string | number;
  onMessageSent: (data: any) => void | Promise<void>;
  onMessageDeleted: (data: any) => void;
  onReactionChanged: (data: any) => void;
  onConversationRead?: (data: any) => void;
  onConnectionRestored: () => void | Promise<void>;
}

export function useIndustryConversationEcho({
  conversationId,
  onMessageSent,
  onMessageDeleted,
  onReactionChanged,
  onConversationRead,
  onConnectionRestored,
}: UseIndustryConversationEchoArgs) {
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [connectionState, setConnectionState] = useState<string>("connecting");
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingAtRef = useRef(0);
  const callbacksRef = useRef({
    onMessageSent,
    onMessageDeleted,
    onReactionChanged,
    onConversationRead,
    onConnectionRestored,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMessageSent,
      onMessageDeleted,
      onReactionChanged,
      onConversationRead,
      onConnectionRestored,
    };
  }, [onMessageSent, onMessageDeleted, onReactionChanged, onConversationRead, onConnectionRestored]);

  useEffect(() => {
    if (!echo || !conversationId) {
      return;
    }

    const pusherConnection = (echo as any).connector?.pusher?.connection;
    const updateConnectionState = (state: { current: string; previous: string }) => {
      setConnectionState(state.current);
      if (state.current === "connected" && state.previous !== "connected") {
        void callbacksRef.current.onConnectionRestored();
      }
    };
    if (pusherConnection) {
      pusherConnection.bind("state_change", updateConnectionState);
      setConnectionState(pusherConnection.state);
    }

    const channelName = `industry-conversation.${conversationId}`;
    const channel = echo.private(channelName);

    const handleMessageSent = async (data: any) => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setIsOtherUserTyping(false);
      await callbacksRef.current.onMessageSent(data);
    };

    const handleMessageDeleted = (data: any) => {
      callbacksRef.current.onMessageDeleted(data);
    };

    const handleReactionChanged = (data: any) => {
      callbacksRef.current.onReactionChanged(data);
    };

    const handleConversationRead = (data: any) => {
      callbacksRef.current.onConversationRead?.(data);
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

    channel.error(() => setConnectionState("subscription_error"));
    channel.listen(".IndustryMessageSent", handleMessageSent);
    channel.listen(".IndustryMessageDeleted", handleMessageDeleted);
    channel.listen(".IndustryMessageReactionChanged", handleReactionChanged);
    channel.listen(".IndustryConversationRead", handleConversationRead);
    channel.listenForWhisper("typing", handleTypingEvent);

    return () => {
      pusherConnection?.unbind("state_change", updateConnectionState);
      channel.stopListening(".IndustryMessageSent", handleMessageSent);
      channel.stopListening(".IndustryMessageDeleted", handleMessageDeleted);
      channel.stopListening(".IndustryMessageReactionChanged", handleReactionChanged);
      channel.stopListening(".IndustryConversationRead", handleConversationRead);
      channel.stopListeningForWhisper("typing", handleTypingEvent);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      echo?.leave(channelName);
    };
  }, [conversationId]);

  const whisperTyping = useCallback(
    (isTyping = true) => {
      if (!echo || !conversationId) return;
      if (!isTyping) {
        lastTypingAtRef.current = 0;
        echo
          .private(`industry-conversation.${conversationId}`)
          .whisper("typing", { typing: false });
        return;
      }
      const now = Date.now();
      if (now - lastTypingAtRef.current > 1000) {
        lastTypingAtRef.current = now;
        echo
          .private(`industry-conversation.${conversationId}`)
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

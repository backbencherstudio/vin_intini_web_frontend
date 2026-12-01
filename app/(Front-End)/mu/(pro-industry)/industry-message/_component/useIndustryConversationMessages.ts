"use client";

import { mergeLatestMessages } from "@/lib/mergeMessages";
import {
  useGetIndustryConversationMessagesQuery,
  useLazyGetIndustryConversationMessagesQuery,
  useMarkReadIndustryMessageMutation,
} from "@/feature/slice/message/industryMessageSlice";
import { useCallback, useEffect, useRef, useState } from "react";

export function useIndustryConversationMessages(
  conversationId: string | number,
  onLoaded?: (res: any) => void,
) {
  const [fetchMessages] = useLazyGetIndustryConversationMessagesQuery();
  const [markReadMessage] = useMarkReadIndustryMessageMutation();

  const [blockOverride, setBlockOverride] = useState<{
    id: string | number;
    isBlocked: boolean;
    blockedByMe: boolean;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const isLoadingOlderRef = useRef(false);
  const loadedConversationIdRef = useRef<string | number | null>(null);
  const activeConversationIdRef = useRef(conversationId);
  const hasInitialMessagesRef = useRef(false);

  useEffect(() => {
    activeConversationIdRef.current = conversationId;
  }, [conversationId]);

  const cachedResult = useGetIndustryConversationMessagesQuery(conversationId, {
    skip: !conversationId,
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    if (!conversationId) return;

    if (cachedResult?.currentData) {
      const res = cachedResult.currentData as any;
      const latest = (res?.data || []) as any[];

      if (loadedConversationIdRef.current !== conversationId) {
        loadedConversationIdRef.current = conversationId;
        hasInitialMessagesRef.current = latest.length > 0;
        setChatMessages(latest);
        setNextCursor(res?.next_cursor || null);
        setHasMore(Boolean(res?.has_more || res?.next_cursor));
        setBlockOverride(null);
        if (latest.length > 0) {
          onLoaded?.(res);
        }
      } else {
        setChatMessages((prev) => mergeLatestMessages(prev, latest));
        if (!hasInitialMessagesRef.current && latest.length > 0) {
          hasInitialMessagesRef.current = true;
          setNextCursor(res?.next_cursor || null);
          setHasMore(Boolean(res?.has_more || res?.next_cursor));
          onLoaded?.(res);
        }
      }
      return;
    }

    if (loadedConversationIdRef.current !== conversationId) {
      hasInitialMessagesRef.current = false;
      setChatMessages([]);
      setNextCursor(null);
      setHasMore(false);
    }
  }, [conversationId, cachedResult?.currentData, onLoaded]);

  const rawConversation = cachedResult?.currentData ?? null;
  const conversation = (() => {
    if (!rawConversation || blockOverride?.id !== conversationId) {
      return rawConversation;
    }
    if (rawConversation.mode === "user" && rawConversation.industry) {
      return {
        ...rawConversation,
        industry: {
          ...rawConversation.industry,
          is_blocked: blockOverride.isBlocked,
          blocked_by_me: blockOverride.blockedByMe,
        },
      };
    }
    if (rawConversation.user) {
      return {
        ...rawConversation,
        user: {
          ...rawConversation.user,
          is_blocked: blockOverride.isBlocked,
          blocked_by_me: blockOverride.blockedByMe,
        },
      };
    }
    return rawConversation;
  })();

  const appendMessage = useCallback((msg: any) => {
    if (!msg?.id) return;
    setChatMessages((prev) =>
      prev.some((m) => Number(m.id) === Number(msg.id)) ? prev : [...prev, msg],
    );
  }, []);

  const prependOlderMessages = useCallback((older: any[]) => {
    setChatMessages((prev) => {
      const existingIds = new Set(prev.map((m: any) => Number(m.id)));
      const uniqueOlder = older.filter((m: any) => !existingIds.has(Number(m.id)));
      return [...uniqueOlder, ...prev];
    });
  }, []);

  const replaceMessage = useCallback((optimisticId: any, finalMessage: any) => {
    setChatMessages((prev) => {
      const hasRealAlready =
        finalMessage?.id != null &&
        Number(finalMessage.id) !== Number(optimisticId) &&
        prev.some((m) => Number(m.id) === Number(finalMessage.id));

      if (hasRealAlready) {
        return prev
          .filter(
            (m) =>
              m.id !== optimisticId && Number(m.id) !== Number(optimisticId),
          )
          .map((m) =>
            Number(m.id) === Number(finalMessage.id)
              ? { ...m, ...finalMessage, is_mine: true }
              : m,
          );
      }

      return prev.map((m) =>
        m.id === optimisticId || Number(m.id) === Number(optimisticId)
          ? { ...finalMessage, is_mine: true }
          : m,
      );
    });
  }, []);

  const markMessagesSeenUpTo = useCallback((lastReadMessageId: number) => {
    if (!lastReadMessageId) return;
    setChatMessages((prev) =>
      prev.map((m) =>
        m.is_mine && Number(m.id) > 0 && Number(m.id) <= Number(lastReadMessageId)
          ? { ...m, is_seen: true }
          : m,
      ),
    );
  }, []);

  const removeMessage = useCallback((messageId: number) => {
    setChatMessages((prev) => prev.filter((m) => Number(m.id) !== Number(messageId)));
  }, []);

  const updateMessageReactions = useCallback((messageId: number, reactions: any[]) => {
    setChatMessages((prev) =>
      prev.map((m) =>
        Number(m.id) === Number(messageId) ? { ...m, reactions } : m,
      ),
    );
  }, []);

  const markConversationRead = useCallback(
    async (id: number | string) => {
      try {
        await markReadMessage(id).unwrap();
      } catch (err) {
        console.error("Failed to mark industry conversation read", err);
      }
    },
    [markReadMessage],
  );

  const loadOlderPage = useCallback(
    async (cursor: string) => {
      if (!conversationId || !cursor || isLoadingOlderRef.current) return null;
      const targetConvId = conversationId;
      isLoadingOlderRef.current = true;
      setIsLoadingOlder(true);
      try {
        const res: any = await fetchMessages({
          id: targetConvId,
          cursor,
        }).unwrap();
        if (activeConversationIdRef.current !== targetConvId) {
          return null;
        }
        if (!res?.data?.length) {
          setHasMore(false);
        } else {
          setNextCursor(res?.next_cursor || null);
          setHasMore(Boolean(res?.has_more || res?.next_cursor));
        }
        return res;
      } catch (err) {
        console.error("Failed to load older messages", err);
        return null;
      } finally {
        isLoadingOlderRef.current = false;
        setIsLoadingOlder(false);
      }
    },
    [conversationId, fetchMessages],
  );

  const syncMessagesAfter = useCallback(
    async (afterId: number) => {
      if (!conversationId) return;
      try {
        const res = await fetchMessages({
          id: conversationId,
          afterId,
        }).unwrap();
        const incoming = (res?.data || []).filter(Boolean);
        if (incoming.length > 0) {
          setChatMessages((prev) => {
            const existingIds = new Set(prev.map((m: any) => Number(m.id)));
            const newOnes = incoming.filter((m: any) => !existingIds.has(Number(m.id)));
            return [...prev, ...newOnes];
          });
        }
      } catch (err) {
        console.error("Failed to sync new messages", err);
      }
    },
    [conversationId, fetchMessages],
  );

  const updateBlockStatus = useCallback(
    (isBlocked: boolean, blockedByMe: boolean) => {
      if (!conversationId) return;
      setBlockOverride({ id: conversationId, isBlocked, blockedByMe });
    },
    [conversationId],
  );

  return {
    conversation,
    chatMessages,
    isInitialLoading: Boolean(conversationId) && !rawConversation && !cachedResult?.isError,
    isConversationError: cachedResult?.isError && !rawConversation,
    retryLoadConversation: cachedResult?.refetch,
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
  };
}


"use client";

import baseApiSlice from "@/feature/slice/baseApi";
import { mergeLatestMessages } from "@/lib/mergeMessages";
import {
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useMarkReadMessageMutation,
} from "@/feature/slice/message/messageSlice";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";

export function useConversationMessages(
  conversationId: string,
  onLoaded?: (res: any) => void,
) {
  const dispatch = useDispatch();

  const [fetchMessages] = useLazyGetConversationMessagesQuery();
  const [markReadMessage] = useMarkReadMessageMutation();

  const [syncedMeta, setSyncedMeta] = useState<{ id: string; data: any } | null>(null);
  const [blockOverride, setBlockOverride] = useState<{
    id: string;
    isBlocked: boolean;
    blockedByMe: boolean;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const isLoadingOlderRef = useRef(false);
  const loadedConversationIdRef = useRef<string | null>(null);
  const activeConversationIdRef = useRef(conversationId);
  const hasInitialMessagesRef = useRef(false);

  useEffect(() => {
    activeConversationIdRef.current = conversationId;
  }, [conversationId]);

  // Always refetch on mount/conversation switch so navigating back never sticks on stale cache.
  const cachedResult = useGetConversationMessagesQuery(conversationId, {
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

    // Avoid showing messages from the previous conversation while this one loads.
    if (loadedConversationIdRef.current !== conversationId) {
      hasInitialMessagesRef.current = false;
      setChatMessages([]);
      setNextCursor(null);
      setHasMore(false);
    }
  }, [conversationId, cachedResult?.currentData, onLoaded]);

  const rawConversation =
    cachedResult.currentData ??
    (syncedMeta?.id === conversationId ? syncedMeta.data : null);

  const conversation =
    rawConversation && blockOverride?.id === conversationId && rawConversation.other_user
      ? {
          ...rawConversation,
          other_user: {
            ...rawConversation.other_user,
            is_blocked: blockOverride.isBlocked,
            blocked_by_me: blockOverride.blockedByMe,
          },
        }
      : rawConversation;

  const appendMessage = useCallback((msg: any) => {
    if (!msg?.id) return;
    setChatMessages((prev) =>
      prev.some((m) => Number(m.id) === Number(msg.id)) ? prev : [...prev, msg],
    );
  }, []);

  const prependOlderMessages = useCallback((older: any[]) => {
    setChatMessages((prev) => {
      const existingIds = new Set(prev.map((m: any) => Number(m.id)));
      const uniqueOlder = older.filter(
        (m: any) => !existingIds.has(Number(m.id)),
      );
      return [...uniqueOlder, ...prev];
    });
  }, []);

  const replaceMessage = useCallback((tempId: number, msg: any) => {
    setChatMessages((prev) => {
      const hasRealAlready =
        msg?.id != null &&
        Number(msg.id) !== Number(tempId) &&
        prev.some((m) => Number(m.id) === Number(msg.id));

      if (hasRealAlready) {
        return prev
          .filter((m) => Number(m.id) !== Number(tempId))
          .map((m) => (Number(m.id) === Number(msg.id) ? { ...m, ...msg } : m));
      }

      return prev.map((m) => (Number(m.id) === Number(tempId) ? msg : m));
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

  const removeMessage = useCallback((tempId: number) => {
    setChatMessages((prev) =>
      prev.filter((m) => Number(m.id) !== Number(tempId)),
    );
  }, []);

  const updateMessageReactions = useCallback(
    (messageId: any, reactions: any[]) => {
      setChatMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)),
      );
      dispatch(
        baseApiSlice.util.invalidateTags([
          { type: "message", id: String(conversationId) },
        ]),
      );
    },
    [conversationId, dispatch],
  );

  const markConversationRead = useCallback(
    async (conversationIdToMark: any) => {
      await markReadMessage(conversationIdToMark).unwrap();
      dispatch(baseApiSlice.util.invalidateTags(["conversationList"]));
    },
    [dispatch, markReadMessage],
  );

  const loadOlderPage = useCallback(
    async (cursor: string) => {
      if (isLoadingOlderRef.current) return null;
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
    async (messageId: number) => {
      let cursor: string | null = null;

      try {
        do {
          const response: any = await fetchMessages({
            id: conversationId,
            afterId: messageId,
            cursor,
          }).unwrap();

          for (const message of response?.data ?? []) {
            appendMessage(message);
          }

          setSyncedMeta({ id: conversationId, data: response });
          cursor = response?.has_more ? response?.next_cursor ?? null : null;
        } while (cursor);
      } catch (error) {
        console.error("Failed to sync messages after reconnect", error);
      }
    },
    [appendMessage, conversationId, fetchMessages],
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
    isInitialLoading: Boolean(conversationId) && !rawConversation && !cachedResult.isError,
    isConversationError: cachedResult.isError && !rawConversation,
    retryLoadConversation: cachedResult.refetch,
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

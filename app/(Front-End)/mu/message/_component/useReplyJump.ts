"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import toast from "react-hot-toast";

interface UseReplyJumpArgs {
  conversationId: string;
  containerRef: RefObject<HTMLDivElement | null>;
  chatMessages: any[];
  nextCursor: string | null;
  hasMore: boolean;
  loadOlderPage: (cursor: string) => Promise<any>;
  prependOlderMessages: (older: any[]) => void;
  captureScrollSnapshot: (container: HTMLDivElement) => void;
}

const MAX_AUTO_LOAD_PAGES = 20;

/**
 * Scroll to a replied message by ID, automatically paginating older history
 * until it renders (or notifying the user if it no longer exists).
 */
export function useReplyJump({
  conversationId,
  containerRef,
  chatMessages,
  nextCursor,
  hasMore,
  loadOlderPage,
  prependOlderMessages,
  captureScrollSnapshot,
}: UseReplyJumpArgs) {
  const [highlightState, setHighlightState] = useState<{
    convId: string;
    id: number | null;
  }>({ convId: conversationId, id: null });
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTargetIdRef = useRef<number | null>(null);
  const jumpLoadInFlightRef = useRef(false);
  const activeConvIdRef = useRef(conversationId);
  const cursorStateRef = useRef({ nextCursor, hasMore });

  useEffect(() => {
    activeConvIdRef.current = conversationId;
    pendingTargetIdRef.current = null;
    jumpLoadInFlightRef.current = false;
  }, [conversationId]);

  useEffect(() => {
    cursorStateRef.current = { nextCursor, hasMore };
  }, [nextCursor, hasMore]);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const scrollAndHighlightElement = useCallback(
    (targetId: number): boolean => {
      const el = document.getElementById(`message-${targetId}`);
      if (!el) return false;

      const container = containerRef.current;
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const targetScrollTop =
          container.scrollTop +
          (elRect.top - containerRect.top) -
          container.clientHeight / 2 +
          elRect.height / 2;

        container.scrollTo({
          top: Math.max(0, targetScrollTop),
          behavior: "smooth",
        });
      } else {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      setHighlightState({ convId: conversationId, id: targetId });
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
      highlightTimeoutRef.current = setTimeout(() => {
        setHighlightState((prev) =>
          prev.id === targetId ? { convId: prev.convId, id: null } : prev,
        );
      }, 1800);

      return true;
    },
    [containerRef, conversationId],
  );

  useEffect(() => {
    const pendingId = pendingTargetIdRef.current;
    if (pendingId === null) return;

    const rafId = requestAnimationFrame(() => {
      if (pendingTargetIdRef.current !== pendingId) return;
      if (scrollAndHighlightElement(pendingId)) {
        pendingTargetIdRef.current = null;
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [chatMessages, scrollAndHighlightElement]);

  const jumpToMessage = useCallback(
    async (rawTargetId: any) => {
      const targetId = Number(rawTargetId);
      if (!rawTargetId || !Number.isFinite(targetId)) return;

      if (scrollAndHighlightElement(targetId)) {
        pendingTargetIdRef.current = null;
        return;
      }

      pendingTargetIdRef.current = targetId;
      if (jumpLoadInFlightRef.current) return;

      const startConvId = conversationId;
      let cursor = cursorStateRef.current.nextCursor;
      let canLoadMore = cursorStateRef.current.hasMore;

      if (!cursor || !canLoadMore) {
        pendingTargetIdRef.current = null;
        toast("Original message is no longer available.");
        return;
      }

      jumpLoadInFlightRef.current = true;
      let found = false;

      try {
        for (let page = 0; page < MAX_AUTO_LOAD_PAGES; page++) {
          if (activeConvIdRef.current !== startConvId || !cursor || !canLoadMore) {
            break;
          }

          const res = await loadOlderPage(cursor);
          if (activeConvIdRef.current !== startConvId) {
            return;
          }
          if (!res?.data?.length) {
            break;
          }

          if (containerRef.current) {
            captureScrollSnapshot(containerRef.current);
          }
          prependOlderMessages(res.data);

          if (res.data.some((m: any) => Number(m.id) === targetId)) {
            found = true;
            break;
          }

          cursor = res?.next_cursor || null;
          canLoadMore = Boolean(res?.has_more || res?.next_cursor);
        }
      } finally {
        jumpLoadInFlightRef.current = false;
      }

      if (
        !found &&
        activeConvIdRef.current === startConvId &&
        !document.getElementById(`message-${targetId}`)
      ) {
        pendingTargetIdRef.current = null;
        toast(
          cursor && canLoadMore
            ? "Could not locate that older message."
            : "Original message is no longer available.",
        );
      }
    },
    [
      captureScrollSnapshot,
      containerRef,
      conversationId,
      loadOlderPage,
      prependOlderMessages,
      scrollAndHighlightElement,
    ],
  );

  const highlightedId =
    highlightState.convId === conversationId ? highlightState.id : null;

  return { highlightedId, jumpToMessage };
}

"use client";

import { useCallback, useEffect, useRef } from "react";

interface PendingScrollAnchor {
  anchorId: string;
  prevTopOffset: number;
  prevScrollHeight: number;
  prevScrollTop: number;
}

export function useMessageScroller() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const pendingAnchorRef = useRef<PendingScrollAnchor | null>(null);
  const pinnedToBottomRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const pendingScrollRef = useRef<"instant" | "smooth" | null>(null);

  const isNearBottom = useCallback((threshold = 80) => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight <= threshold;
  }, []);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = containerRef.current;
    if (!el) return;
    pinnedToBottomRef.current = true;
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    } else {
      el.scrollTop = el.scrollHeight;
      lastScrollTopRef.current = el.scrollTop;
    }
  }, []);

  const requestScrollToBottom = useCallback((smooth = false) => {
    pinnedToBottomRef.current = true;
    pendingScrollRef.current = smooth ? "smooth" : "instant";
  }, []);

  const flushPendingScroll = useCallback(() => {
    const mode = pendingScrollRef.current;
    if (!mode || pendingAnchorRef.current) return;
    pendingScrollRef.current = null;
    scrollToBottom(mode === "smooth");
  }, [scrollToBottom]);

  const resetScrollState = useCallback(() => {
    pendingAnchorRef.current = null;
    pendingScrollRef.current = null;
    pinnedToBottomRef.current = true;
    lastScrollTopRef.current = 0;
  }, []);

  const updatePinnedState = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = el.scrollTop < lastScrollTopRef.current - 2;
    lastScrollTopRef.current = el.scrollTop;

    if (scrolledUp) {
      pinnedToBottomRef.current = false;
      return;
    }

    if (distanceFromBottom <= 32) {
      pinnedToBottomRef.current = true;
    } else if (distanceFromBottom > 60) {
      pinnedToBottomRef.current = false;
    }
  }, []);

  const captureScrollSnapshot = useCallback((el?: HTMLDivElement | null) => {
    const container = el ?? containerRef.current;
    if (!container) return;

    pinnedToBottomRef.current = false;
    pendingScrollRef.current = null;

    const containerRect = container.getBoundingClientRect();
    const messageEls = container.querySelectorAll<HTMLElement>("[data-message-id]");
    let anchorEl: HTMLElement | null = null;

    for (let i = 0; i < messageEls.length; i += 1) {
      const candidate = messageEls[i];
      const rect = candidate.getBoundingClientRect();
      if (rect.bottom > containerRect.top + 4) {
        anchorEl = candidate;
        break;
      }
    }
    if (!anchorEl && messageEls.length > 0) {
      anchorEl = messageEls[0];
    }

    const anchorId = anchorEl?.getAttribute("data-message-id") ?? "";
    const prevTopOffset = anchorEl
      ? anchorEl.getBoundingClientRect().top - containerRect.top
      : 0;

    pendingAnchorRef.current = {
      anchorId,
      prevTopOffset,
      prevScrollHeight: container.scrollHeight,
      prevScrollTop: container.scrollTop,
    };
  }, []);

  // Must be invoked from useLayoutEffect after chatMessages / typing state changes
  // so scroll restoration executes synchronously before browser paint.
  const onLayoutCommit = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    const anchor = pendingAnchorRef.current;
    if (anchor) {
      pendingAnchorRef.current = null;
      let restored = false;

      if (anchor.anchorId) {
        const escapedId = anchor.anchorId.replace(/"/g, '\\"');
        const anchorEl = el.querySelector<HTMLElement>(
          `[data-message-id="${escapedId}"]`,
        );
        if (anchorEl) {
          const newTopOffset =
            anchorEl.getBoundingClientRect().top - el.getBoundingClientRect().top;
          const delta = newTopOffset - anchor.prevTopOffset;
          if (Math.abs(delta) > 0.5) {
            el.scrollTop += delta;
          }
          restored = true;
        }
      }

      if (!restored) {
        const addedHeight = el.scrollHeight - anchor.prevScrollHeight;
        if (addedHeight > 0) {
          el.scrollTop = anchor.prevScrollTop + addedHeight;
        }
      }

      lastScrollTopRef.current = el.scrollTop;
      return;
    }

    flushPendingScroll();
  }, [flushPendingScroll]);

  useEffect(() => {
    const el = containerRef.current;
    const content = contentRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (
        pinnedToBottomRef.current &&
        pendingAnchorRef.current === null &&
        pendingScrollRef.current === null
      ) {
        el.scrollTop = el.scrollHeight;
        lastScrollTopRef.current = el.scrollTop;
      }
    });
    observer.observe(el);
    if (content) observer.observe(content);

    return () => observer.disconnect();
  }, []);

  return {
    containerRef,
    contentRef,
    isNearBottom,
    scrollToBottom,
    requestScrollToBottom,
    onLayoutCommit,
    resetScrollState,
    updatePinnedState,
    captureScrollSnapshot,
  };
}

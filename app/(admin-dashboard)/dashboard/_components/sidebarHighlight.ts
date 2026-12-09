"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Lets a detail page (e.g. /dashboard/user-management/users/2) tell the
 * sidebar which menu entry it belongs to (e.g. "Industry Pro Users"), since
 * the URL alone doesn't say. The highlight is tied to the page's path, so it
 * never leaks onto another page.
 */
type Highlight = { path: string; href: string } | null;

let current: Highlight = null;
const listeners = new Set<() => void>();

const setHighlight = (next: Highlight) => {
  current = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Sidebar side: the href to highlight for the current path, if any. */
export function useSidebarHighlight(pathname: string): string | null {
  const highlight = useSyncExternalStore(subscribe, () => current, () => null);
  return highlight && highlight.path === pathname ? highlight.href : null;
}

/** Page side: highlight `href` in the sidebar while this page is mounted. */
export function useHighlightSidebarItem(pathname: string, href: string | null) {
  useEffect(() => {
    if (!href) return;
    setHighlight({ path: pathname, href });
    return () => {
      if (current?.path === pathname && current.href === href) setHighlight(null);
    };
  }, [pathname, href]);
}

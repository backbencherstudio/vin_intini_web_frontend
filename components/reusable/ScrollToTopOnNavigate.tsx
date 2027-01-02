"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Set by keepScrollOnNextNavigation() for the one navigation that follows.
let keepScrollOnce = false;

/**
 * Call from a link's onClick when the next page should keep the scroll position:
 * tabs under a page header (the company page's Posts / Jobs / Products /
 * Publications), where jumping to the top would hide the tab just chosen.
 */
export function keepScrollOnNextNavigation() {
  keepScrollOnce = true;
}

/**
 * Opens every new page from the top.
 *
 * Next.js keeps the current scroll position when the new page is already in
 * the viewport, so leaving the feed half-way down landed the visitor in the
 * middle of the next page. Back/forward navigation is left alone so the
 * browser can restore where the visitor was, and hash links keep their anchor.
 */
export default function ScrollToTopOnNavigate() {
  const pathname = usePathname();
  const isHistoryNavigation = useRef(false);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    const markHistoryNavigation = () => {
      isHistoryNavigation.current = true;
    };

    window.addEventListener("popstate", markHistoryNavigation);

    return () => window.removeEventListener("popstate", markHistoryNavigation);
  }, []);

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }
    previousPathname.current = pathname;

    if (keepScrollOnce) {
      keepScrollOnce = false;
      return;
    }

    if (isHistoryNavigation.current) {
      isHistoryNavigation.current = false;
      return;
    }

    if (window.location.hash) {
      return;
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}

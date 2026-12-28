"use client";

import type { ReactNode } from "react";

/**
 * A link to a section of this page that scrolls there on every click. Next's Link does nothing
 * when the URL already ends with the same #hash (after the visitor has scrolled back up).
 */
export default function ScrollToSectionLink({
  href,
  className,
  children,
}: {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        const target = document.getElementById(href.slice(1));
        if (!target) return;
        event.preventDefault();
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        if (window.location.hash !== href) {
          window.history.replaceState(null, "", href);
        }
      }}
    >
      {children}
    </a>
  );
}

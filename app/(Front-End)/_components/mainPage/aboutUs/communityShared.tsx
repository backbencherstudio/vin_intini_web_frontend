"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Shared pieces of the Meet the Team and Testimonies sections. */

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function SectionHeader({
  eyebrow,
  title,
  highlight,
  description,
  headingId,
}: {
  headingId?: string;
  /** Small label above the heading; left out where it would repeat the heading. */
  eyebrow?: string;
  title: string;
  highlight: string;
  description?: string;
}) {
  return (
    // Wide enough for a one-line description from lg up; it wraps naturally on smaller screens.
    <div className="mx-auto max-w-4xl space-y-3 text-center">
      {eyebrow && (
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primaryColor sm:text-base">
          {eyebrow}
        </p>
      )}
      <h2 id={headingId} className="text-2xl font-semibold leading-[130%] text-blackColor sm:text-3xl lg:text-4xl xl:text-5xl">
        {title} <span className="text-primaryColor">{highlight}</span>
      </h2>
      {description && (
        <p className="text-sm font-light leading-[160%] text-[#404040] md:text-base xl:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}

/**
 * Long text is clamped with a Read more toggle, so cards in a row keep a similar height
 * whatever the admin writes. The toggle appears only when the clamp really hides text,
 * measured again whenever the card is resized.
 */
export function ExpandableText({
  text,
  clampClassName,
  className,
  toggleClassName = "text-primaryColor",
  render,
}: {
  text: string;
  clampClassName: string;
  className?: string;
  /** Colour of the Read more toggle, for text on a dark background. */
  toggleClassName?: string;
  render?: (text: string) => ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || expanded) return;
    const measure = () => setOverflows(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div>
      <p
        ref={ref}
        className={`whitespace-pre-line break-words ${className ?? ""} ${
          expanded ? "" : clampClassName
        }`}
      >
        {render ? render(text) : text}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className={`mt-1.5 cursor-pointer rounded text-sm font-semibold ${toggleClassName} hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor/40`}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

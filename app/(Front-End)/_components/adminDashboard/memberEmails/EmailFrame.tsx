"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A rendered email in a sandboxed frame (no scripts), as tall as the email itself. Links
 * open in a new tab.
 */
export default function EmailFrame({
  html,
  width = "100%",
}: {
  html: string;
  width?: string;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const [height, setHeight] = useState(600);

  // Grow the frame to the email's height, and again whenever the email reflows (new
  // text, or a new width).
  const watchFrame = () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.body) return;
    // The email's outer margin collapses through <body>, so measure to the bottom edge
    // of its last block, margin included.
    const fit = () => {
      const view = doc.defaultView;
      const bottom = Array.from(doc.body.children).reduce((max, child) => {
        const margin = parseFloat(
          view?.getComputedStyle(child).marginBottom ?? "0",
        );
        return Math.max(
          max,
          child.getBoundingClientRect().bottom + (view?.scrollY ?? 0) + margin,
        );
      }, 0);
      setHeight(Math.max(Math.ceil(bottom), 400));
    };
    observerRef.current?.disconnect();
    observerRef.current = new ResizeObserver(fit);
    observerRef.current.observe(doc.body);
    fit();
  };

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return (
    <iframe
      ref={frameRef}
      title="Email"
      srcDoc={html.replace("<head>", '<head><base target="_blank">')}
      onLoad={watchFrame}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      style={{ width, height }}
      className="mx-auto block max-w-full rounded-md border-0 bg-white transition-[width]"
    />
  );
}

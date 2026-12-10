/**
 * Allowlist HTML sanitizer for user-written rich text (Jodit output: posts,
 * job descriptions, product descriptions, publications).
 *
 * Every tag is rebuilt from scratch: only known-safe tags survive, and only
 * known-safe attributes are copied onto them, with URLs checked against a
 * protocol allowlist. Anything else (event handlers in any spelling such as
 * `<img src=x/onerror=...>`, `javascript:` URLs, scripts, frames, SVG, forms)
 * cannot survive, because it is never written back out.
 *
 * Pure string processing, so it gives the same result on the server and in
 * the browser (no hydration mismatch) and needs no extra dependency.
 */

const ALLOWED_TAGS = new Set([
  "a", "abbr", "b", "blockquote", "br", "caption", "code", "col", "colgroup", "dd", "del", "div", "dl", "dt",
  "em", "figcaption", "figure", "font", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "ins", "kbd", "li",
  "mark", "ol", "p", "pre", "q", "s", "small", "span", "strike", "strong", "sub", "sup", "table", "tbody", "td",
  "tfoot", "th", "thead", "tr", "u", "ul",
]);

/** Tags whose whole content is dropped, not just the tag itself. */
const DROP_WITH_CONTENT = [
  "script", "style", "iframe", "frame", "frameset", "object", "embed", "applet", "svg", "math", "template",
  "noscript", "noembed", "noframes", "textarea", "select", "button", "title", "xmp", "plaintext", "head",
];

const VOID_TAGS = new Set(["br", "hr", "img", "col"]);

const GLOBAL_ATTRIBUTES = new Set(["class", "style", "title", "dir", "lang", "align"]);

const TAG_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel", "name"]),
  img: new Set(["src", "alt", "width", "height"]),
  td: new Set(["colspan", "rowspan", "width", "valign"]),
  th: new Set(["colspan", "rowspan", "width", "valign", "scope"]),
  col: new Set(["span", "width"]),
  colgroup: new Set(["span", "width"]),
  table: new Set(["border", "cellpadding", "cellspacing", "width"]),
  ol: new Set(["start", "type", "reversed"]),
  font: new Set(["color", "size", "face"]),
  blockquote: new Set(["cite"]),
  q: new Set(["cite"]),
};

const URL_ATTRIBUTES = new Set(["href", "src", "cite"]);

const SAFE_LINK_PROTOCOLS = new Set(["http", "https", "mailto", "tel"]);

const SAFE_IMAGE_DATA_URL = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;

/** CSS that can load resources or run code in some browsers. */
const UNSAFE_CSS = /expression\s*\(|url\s*\(|@import|behavior\s*:|-moz-binding|javascript:|vbscript:|\\/i;

const ATTRIBUTE_PATTERN = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", colon: ":", tab: "\t", newline: "\n" };

/** Decode entities the way the browser does inside attribute values, so `jav&#x61;script:` is caught. */
function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function isSafeUrl(rawValue: string, attribute: string): boolean {
  // Browsers ignore control characters and whitespace inside the scheme.
  const value = decodeEntities(rawValue).replace(/[\u0000- \u007f-\u009f]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase();

  if (!scheme) {
    return true; // relative URL, fragment or query
  }
  if (attribute === "src" && scheme === "data") {
    return SAFE_IMAGE_DATA_URL.test(decodeEntities(rawValue).trim());
  }
  if (attribute === "src") {
    return scheme === "http" || scheme === "https";
  }

  return SAFE_LINK_PROTOCOLS.has(scheme);
}

function escapeAttribute(value: string): string {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildAttributes(tag: string, rawAttributes: string): string {
  const allowedForTag = TAG_ATTRIBUTES[tag];
  const kept: string[] = [];
  const seen = new Set<string>();
  let opensNewTab = false;

  for (const match of rawAttributes.matchAll(ATTRIBUTE_PATTERN)) {
    const name = match[1].toLowerCase();
    if (seen.has(name) || !(GLOBAL_ATTRIBUTES.has(name) || allowedForTag?.has(name))) {
      continue;
    }

    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (URL_ATTRIBUTES.has(name) && !isSafeUrl(value, name)) {
      continue;
    }
    if (name === "style" && UNSAFE_CSS.test(decodeEntities(value))) {
      continue;
    }
    if (name === "target") {
      if (value !== "_blank" && value !== "_self") {
        continue;
      }
      opensNewTab = value === "_blank";
    }
    if (name === "rel") {
      continue; // rebuilt below
    }

    seen.add(name);
    kept.push(`${name}="${escapeAttribute(value)}"`);
  }

  if (tag === "a" && opensNewTab) {
    kept.push('rel="noopener noreferrer nofollow"');
  }

  return kept.length > 0 ? ` ${kept.join(" ")}` : "";
}

export function sanitizeRichHtml(html?: string | null): string {
  if (!html) return "";

  let cleaned = html.replace(/<!--[\s\S]*?(?:-->|$)/g, "");

  // Remove dangerous elements together with everything inside them.
  for (const tag of DROP_WITH_CONTENT) {
    cleaned = cleaned.replace(new RegExp(`<${tag}\\b[\\s\\S]*?(?:<\\/${tag}\\s*>|$)`, "gi"), "");
  }

  // Rebuild every remaining tag; anything that is not a well-formed allowed tag is escaped as text.
  return cleaned
    .replace(/<(\/?)([a-z][a-z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[<>]/gi, (match, closing: string, rawTag: string, rawAttributes: string) => {
      if (match === "<") return "&lt;";
      if (match === ">") return "&gt;";

      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }
      if (closing) {
        return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
      }

      return `<${tag}${buildAttributes(tag, rawAttributes)}>`;
    })
    .trim();
}

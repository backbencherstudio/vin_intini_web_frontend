import { sanitizeRichHtml } from "@/lib/sanitizeHtml";
/**
 * Security and validation helpers for Job Management across Admin, Industry, and Public views.
 */

export function sanitizeJobHtml(html?: string | null): string {
  return sanitizeRichHtml(html);
}

export function getSafeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return null;
  }

  try {
    const withProto = trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidWebUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true; // Optional field
  const trimmed = url.trim();
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
  try {
    const withProto = trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProto);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

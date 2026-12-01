"use client";

import { getToken } from "@/lib/token";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://vini.softvenceomegaforce.cloud/api";

export interface DownloadChatAttachmentArgs {
  url: string;
  fileName?: string | null;
  messageId?: number | string | null;
  isIndustry?: boolean;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

/**
 * Download a chat image/file cleanly across origins using the authorized API
 * download endpoint when possible, falling back to direct blob fetch.
 */
export async function downloadChatAttachment({
  url,
  fileName,
  messageId,
  isIndustry = false,
}: DownloadChatAttachmentArgs): Promise<void> {
  const resolvedName =
    fileName?.trim() ||
    url.split("?")[0].split("/").pop() ||
    "attachment";

  if (url.startsWith("blob:")) {
    const res = await fetch(url);
    const blob = await res.blob();
    triggerBlobDownload(blob, resolvedName);
    return;
  }

  const numericId = Number(messageId);
  if (Number.isFinite(numericId) && numericId > 0) {
    const token = await getToken();
    const endpoint = isIndustry
      ? `${API_BASE_URL}/industry-messages/${numericId}/download`
      : `${API_BASE_URL}/messages/${numericId}/download`;

    const res = await fetch(endpoint, {
      method: "GET",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }

    const blob = await res.blob();
    triggerBlobDownload(blob, resolvedName);
    return;
  }

  const directRes = await fetch(url);
  if (!directRes.ok) {
    throw new Error(`Download failed (${directRes.status})`);
  }
  const blob = await directRes.blob();
  triggerBlobDownload(blob, resolvedName);
}

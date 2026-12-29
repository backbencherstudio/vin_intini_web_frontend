import { baseApiSlice, refreshAccessTokenOnce } from "@/feature/slice/baseApi";
import {
  dismissUpload,
  setError,
  setStage,
  setSuccess,
  startUpload,
  updateProgress,
  type UploadLabels,
} from "@/feature/slice/postUpload/postUploadSlice";
import { store } from "@/feature/store";
import { getToken } from "@/lib/token";
import toast from "react-hot-toast";

export function formatUploadFileSize(bytes: number): string {
  if (!bytes) return "0 MB";
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export function truncateUploadFileName(name: string, maxLen = 32): string {
  if (!name || name.length <= maxLen) return name || "";
  const lastDot = name.lastIndexOf(".");
  if (lastDot === -1) return `${name.slice(0, maxLen - 3)}...`;
  const ext = name.slice(lastDot);
  const base = name.slice(0, lastDot);
  return `${base.slice(0, Math.max(8, maxLen - ext.length - 3))}...${ext}`;
}

export interface BackgroundUploadConfig {
  url: string; // e.g. "/posts" or "/industry/post/create"
  formData: FormData;
  fileName?: string;
  fileSize?: string;
  isVideo?: boolean;
  postExcerpt?: string;
  totalBytes?: number;
  /** Set for uploads that are not posts: their dock wording and the cache to refresh on success. */
  labels?: UploadLabels;
  invalidateTags?: Parameters<typeof baseApiSlice.util.invalidateTags>[0];
}

let activeXhr: XMLHttpRequest | null = null;
let lastConfig: BackgroundUploadConfig | null = null;
let dismissTimer: NodeJS.Timeout | null = null;

export async function startBackgroundPostUpload(
  config: BackgroundUploadConfig,
  hasRetriedAuth = false,
) {
  lastConfig = config;

  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimer = null;
  }

  // Cancel any existing active upload
  if (activeXhr) {
    try {
      activeXhr.abort();
    } catch {}
    activeXhr = null;
  }

  // Calculate approximate total size if not provided
  let calculatedSize = config.totalBytes || 0;
  if (!calculatedSize) {
    config.formData.forEach((value) => {
      if (value instanceof File) {
        calculatedSize += value.size;
      }
    });
  }

  // 1. Dispatch initial state to Redux
  store.dispatch(
    startUpload({
      fileName: config.fileName,
      fileSize: config.fileSize,
      isVideo: config.isVideo,
      postExcerpt: config.postExcerpt,
      totalBytes: calculatedSize,
      labels: config.labels,
    }),
  );

  const token = await getToken();
  const rawBaseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://vini.softvenceomegaforce.cloud/api";
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const endpoint = config.url.startsWith("/") ? config.url : `/${config.url}`;
  const fullUrl = config.url.startsWith("http") ? config.url : `${baseUrl}${endpoint}`;

  return new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    activeXhr = xhr;

    xhr.open("POST", fullUrl, true);
    xhr.withCredentials = true;

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    xhr.setRequestHeader("Accept", "application/json");

    // Track real network upload progress
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        store.dispatch(
          updateProgress({
            progress: percent,
            loadedBytes: event.loaded,
            totalBytes: event.total,
          }),
        );

        if (percent >= 99) {
          store.dispatch(setStage("processing"));
        }
      }
    };

    xhr.onload = () => {
      activeXhr = null;
      if (xhr.status === 401 && !hasRetriedAuth) {
        refreshAccessTokenOnce()
          .then((newToken) => {
            if (newToken) {
              return startBackgroundPostUpload(config, true).then(resolve, reject);
            }
            const errorMsg = "Your session expired. Please log in again.";
            store.dispatch(setError(errorMsg));
            toast.error(errorMsg);
            reject(new Error(errorMsg));
          })
          .catch(() => {
            const errorMsg = "Your session expired. Please log in again.";
            store.dispatch(setError(errorMsg));
            toast.error(errorMsg);
            reject(new Error(errorMsg));
          });
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300 && config.labels) {
        store.dispatch(setSuccess(config.labels.success));
        if (config.invalidateTags) {
          store.dispatch(baseApiSlice.util.invalidateTags(config.invalidateTags));
        }
        toast.success(config.labels.success);
        dismissTimer = setTimeout(() => {
          store.dispatch(dismissUpload());
        }, 4500);
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve({ success: true });
        }
      } else if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText);
          const successMsg = res.message || "Post published successfully!";
          store.dispatch(setSuccess(successMsg));

          // Invalidate cache and notify feed
          store.dispatch(baseApiSlice.util.invalidateTags(["Post", "group"]));
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("post-created"));
          }

          toast.success(successMsg);

          // Auto-dismiss dock after 4.5 seconds
          dismissTimer = setTimeout(() => {
            store.dispatch(dismissUpload());
          }, 4500);

          resolve(res);
        } catch {
          store.dispatch(setSuccess("Post published successfully!"));
          store.dispatch(baseApiSlice.util.invalidateTags(["Post", "group"]));
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("post-created"));
          }
          dismissTimer = setTimeout(() => {
            store.dispatch(dismissUpload());
          }, 4500);
          resolve({ success: true });
        }
      } else {
        let errorMsg = config.labels ? "Could not save. Please try again." : "Failed to publish post.";
        if (xhr.status === 413) {
          // The web server refuses the whole request before the app sees it (an HTML page, not JSON).
          errorMsg = "This upload is too large. Keep all files together under 200 MB.";
        } else {
          try {
            const res = JSON.parse(xhr.responseText);
            errorMsg = res?.message || errorMsg;
          } catch {}
        }
        store.dispatch(setError(errorMsg));
        toast.error(errorMsg);
        reject(new Error(errorMsg));
      }
    };

    xhr.onerror = () => {
      activeXhr = null;
      const errorMsg = "Network error occurred during upload. Please check your connection.";
      store.dispatch(setError(errorMsg));
      toast.error(errorMsg);
      reject(new Error(errorMsg));
    };

    xhr.ontimeout = () => {
      activeXhr = null;
      const errorMsg = "Upload timed out. The file might be too large or the server is busy.";
      store.dispatch(setError(errorMsg));
      toast.error(errorMsg);
      reject(new Error(errorMsg));
    };

    xhr.onabort = () => {
      activeXhr = null;
      store.dispatch(dismissUpload());
      toast("Upload cancelled.");
    };

    xhr.send(config.formData);
  });
}

export function cancelBackgroundPostUpload() {
  if (activeXhr) {
    try {
      activeXhr.abort();
    } catch {}
    activeXhr = null;
  }
  store.dispatch(dismissUpload());
}

export function retryBackgroundPostUpload() {
  if (lastConfig) {
    startBackgroundPostUpload(lastConfig);
  }
}

import { clearToken, getToken, setToken } from "@/lib/token";
import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://vini.softvenceomegaforce.cloud/api";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
  prepareHeaders: async (headers) => {
    const token = await getToken();

    if (token) headers.set("Authorization", `Bearer ${token}`);
    headers.set("Accept", "application/json");
    // Lets the API format dates and times in the viewer's own time zone.
    const timeZone = browserTimeZone();
    if (timeZone) headers.set("X-Timezone", timeZone);
    return headers;
  },
});

export function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

let isRedirectingToLogin = false;
let refreshPromise: Promise<string | null> | null = null;

const AUTH_EXEMPT_ENDPOINTS = ["/login", "/admin/login", "/register", "/sign-up", "/refresh", "/logout"];

// Signed-out steps (2FA sign-in, account restore, forgot password): a 401 here
// means a wrong code or password, so the page shows the error instead of
// sending the user back to the login page.
const SIGNED_OUT_ENDPOINTS = new Set([
  "/2fa/verify-login",
  "/2fa/recovery-init",
  "/2fa/recovery-send-otp",
  "/2fa/recovery-verify",
  "/2fa/recovery/resend-otp",
  "/account/restore",
  "/send-otp",
  "/verify-otp",
  "/password-reset",
]);

async function runTokenRefresh(tokenBeforeLock: string | null): Promise<string | null> {
  // Another browser tab may have already rotated the token while we waited for the lock.
  const latestToken = await getToken();
  if (latestToken && tokenBeforeLock && latestToken !== tokenBeforeLock) {
    return latestToken;
  }

  const activeToken = latestToken || tokenBeforeLock;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const refreshRes = await fetch(`${API_BASE_URL}/refresh`, {
    method: "POST",
    credentials: "include",
    headers,
  });

  if (!refreshRes.ok) {
    return null;
  }

  const refreshData = await refreshRes.json();
  const newToken = refreshData?.token || refreshData?.data?.token;
  if (typeof newToken === "string" && newToken.length > 0) {
    await setToken(newToken);
    return newToken;
  }

  return null;
}

export async function refreshAccessTokenOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const tokenBeforeLock = await getToken();
        const locks =
          typeof navigator !== "undefined" ? navigator.locks : undefined;

        if (locks && typeof locks.request === "function") {
          return await locks.request("mu_auth_refresh", () =>
            runTokenRefresh(tokenBeforeLock),
          );
        }

        return await runTokenRefresh(tokenBeforeLock);
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const requestUrl = typeof args === "string" ? args : args.url;
    const isExempt =
      SIGNED_OUT_ENDPOINTS.has(requestUrl?.split("?")[0] ?? "") ||
      AUTH_EXEMPT_ENDPOINTS.some((path) => requestUrl?.includes(path));

    if (!isExempt) {
      const currentToken = await getToken();

      // Attempt a deduplicated silent token refresh (uses HttpOnly mu_refresh_token cookie + Bearer fallback)
      if (currentToken) {
        const newToken = await refreshAccessTokenOnce();
        if (newToken) {
          result = await rawBaseQuery(args, api, extraOptions);
          if (!result.error || result.error.status !== 401) {
            return result;
          }
        }
      }

      // Clear stale token and redirect to login
      await clearToken();

      if (typeof window !== "undefined" && !isRedirectingToLogin) {
        const pathname = window.location.pathname;
        const isLoginPage =
          pathname === "/login" || pathname === "/admin/login";

        if (!isLoginPage) {
          isRedirectingToLogin = true;
          const loginUrl = pathname.startsWith("/dashboard")
            ? "/admin/login"
            : "/login";
          window.location.replace(loginUrl);
        }
      }
    }
  }

  if (result.error && result.error.status === 403) {
    const errorData = result.error.data as
      | { code?: string; message?: string }
      | undefined;

    if (
      typeof window !== "undefined" &&
      errorData?.code === "PROFILE_SETUP_INCOMPLETE"
    ) {
      window.dispatchEvent(
        new CustomEvent("mu:profile-setup-required", {
          detail: { message: errorData.message },
        }),
      );
    }
  }

  return result;
};

export const baseApiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  endpoints: () => ({}),
  tagTypes: [
    "User",
    "Post",
    "Notifications",
    "adminNotifications",
    "MemberEmails",
    "conversationList",
    "getConversationList",
    "message",
    "loginActivities",
    "activeSessions",
    "overview",
    "connect",
    "psychology",
    "follow",
    "group",
    "neuroscience",
    "Comment",
    "Like",
    "experience",
    "study",
    "university",
    "state",
    "residencies",
    "facilities",
    "postBaccalaureatePrograms",
    "postBaccalaureateCategories",
    "Employment",
    "subscription",
    "plan",
    "category",
    "publication",
    "Company",
    "UserJob",
    "Job",
    "Analytic",
    "Advertisement",
    "publications",
    "partner",
    "boosting",
    "integrationSettings",
    "adminPage",
    "industryConversationList",
    "industryMessage",
    "adminDashboard",
    "adminProducts",
    "adminJobs",
    "adminJobApplicants",
    "JobPreference",
    "city",
    "contactMessages",
    "institutionReports",
    "experienceCompanies",
    "adminSkills",
    "userReports",
    "Safety",
    "adminPosts",
    "adminGroups",
  ],
});

export default baseApiSlice;

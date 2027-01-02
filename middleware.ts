import { NextRequest, NextResponse } from "next/server";
import { COOKIE_MAX_AGE } from "./lib/token";

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://vini.softvenceomegaforce.cloud/api";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/admin/login",
  "/sign-up",
  "/forgot-password",
  "/privacy-policy",
  "/terms-conditions",
  "/two-factor",
  "/backup-codes",
  "/recovery-email",
  "/email-verify-code",
  "/account-recovery",
  "/confirm-email-change",
  // Alert emails' unsubscribe confirmation: opened from an email, signed in or not.
  "/unsubscribed",
];

interface JwtPayload {
  sub?: number | string;
  role?: string;
  is_verified?: boolean;
  exp?: number;
  jti?: string;
  [key: string]: unknown;
}

function parseJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(payload: JwtPayload | null): boolean {
  if (!payload || typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now();
}

async function resolveOnboardingStatus(
  token: string,
): Promise<{ valid: boolean; isOnboarded: boolean | null }> {
  try {
    const meRes = await fetch(`${API_BASE_URL}/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (meRes.status === 401 || meRes.status === 403) {
      return { valid: false, isOnboarded: null };
    }

    if (meRes.ok) {
      const meData = await meRes.json();
      return { valid: true, isOnboarded: meData?.is_onboarding === true };
    }
  } catch {
    // Transient network error: allow client layout fallback
  }

  return { valid: true, isOnboarded: null };
}

function setAuthCookie(response: NextResponse, token: string, isHttps = true) {
  response.cookies.set("accessToken", token, {
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: isHttps,
  });
  response.cookies.set("accessTokenIssuedAt", Date.now().toString(), {
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: isHttps,
  });
  return response;
}

function clearAuthCookie(response: NextResponse) {
  response.cookies.delete("accessToken");
  response.cookies.delete("accessTokenIssuedAt");
  return response;
}

function isSameApiHost(apiBaseUrl: string, requestHost: string): boolean {
  try {
    return new URL(apiBaseUrl).host === requestHost;
  } catch {
    return false;
  }
}

function isPrefetchRequest(request: NextRequest): boolean {
  const secPurpose = (request.headers.get("sec-purpose") || "").toLowerCase();
  return (
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch" ||
    secPurpose.includes("prefetch")
  );
}

function buildUpdatedCookieHeader(
  rawCookieHeader: string | null,
  updates: Record<string, string>,
): string {
  const cookieMap = new Map<string, string>();
  if (rawCookieHeader) {
    for (const part of rawCookieHeader.split(";")) {
      const idx = part.indexOf("=");
      if (idx > 0) {
        const name = part.slice(0, idx).trim();
        const val = part.slice(idx + 1).trim();
        if (name) cookieMap.set(name, val);
      }
    }
  }
  for (const [key, val] of Object.entries(updates)) {
    cookieMap.set(key, val);
  }
  return Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

interface RefreshAttemptResult {
  ok: boolean;
  newToken: string | null;
  shouldClearAuth: boolean;
  setCookies: string[];
}

const REFRESH_CACHE_TTL_MS = 15_000;
const MAX_RECENT_REFRESHES = 200;
const inflightRefreshes = new Map<string, Promise<RefreshAttemptResult>>();
const recentRefreshes = new Map<
  string,
  { result: RefreshAttemptResult; expiresAt: number }
>();

function pruneRecentRefreshes(now: number) {
  for (const [k, entry] of recentRefreshes.entries()) {
    if (entry.expiresAt <= now) {
      recentRefreshes.delete(k);
    }
  }
  while (recentRefreshes.size > MAX_RECENT_REFRESHES) {
    const oldestKey = recentRefreshes.keys().next().value;
    if (!oldestKey) break;
    recentRefreshes.delete(oldestKey);
  }
}

async function performDeduplicatedRefresh(params: {
  cacheKey: string;
  currentToken: string | null;
  cookieHeader: string | null;
  isSameOriginApi: boolean;
  clientIp: string | null;
  clientUserAgent: string | null;
}): Promise<RefreshAttemptResult> {
  const now = Date.now();
  pruneRecentRefreshes(now);

  const cached = recentRefreshes.get(params.cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.result;
  }

  const existingInflight = inflightRefreshes.get(params.cacheKey);
  if (existingInflight) {
    return existingInflight;
  }

  const refreshPromise = (async (): Promise<RefreshAttemptResult> => {
    try {
      const refreshHeaders: Record<string, string> = {
        Accept: "application/json",
      };
      if (params.currentToken) {
        refreshHeaders.Authorization = `Bearer ${params.currentToken}`;
      }
      // Only forward Cookie header when API shares the exact same host as Next.js;
      // across subdomains/origins, mu_refresh_token belongs strictly to the API host.
      if (params.isSameOriginApi && params.cookieHeader) {
        refreshHeaders.Cookie = params.cookieHeader;
      }
      if (params.clientIp) {
        refreshHeaders["X-Forwarded-For"] = params.clientIp;
      }
      if (params.clientUserAgent) {
        refreshHeaders["User-Agent"] = params.clientUserAgent;
      }

      const refreshRes = await fetch(`${API_BASE_URL}/refresh`, {
        method: "POST",
        headers: refreshHeaders,
        cache: "no-store",
      });

      const getSetCookie = (
        refreshRes.headers as Headers & { getSetCookie?: () => string[] }
      ).getSetCookie;
      const setCookies =
        params.isSameOriginApi && typeof getSetCookie === "function"
          ? getSetCookie.call(refreshRes.headers)
          : [];

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        const newToken =
          refreshData?.token || refreshData?.data?.token || null;
        const result: RefreshAttemptResult = {
          ok: Boolean(newToken),
          newToken: typeof newToken === "string" ? newToken : null,
          shouldClearAuth: false,
          setCookies,
        };
        recentRefreshes.set(params.cacheKey, {
          result,
          expiresAt: Date.now() + REFRESH_CACHE_TTL_MS,
        });
        return result;
      }

      const shouldClearAuth =
        refreshRes.status === 401 || refreshRes.status === 403;
      const failResult: RefreshAttemptResult = {
        ok: false,
        newToken: null,
        shouldClearAuth,
        setCookies,
      };
      if (shouldClearAuth) {
        recentRefreshes.set(params.cacheKey, {
          result: failResult,
          expiresAt: Date.now() + REFRESH_CACHE_TTL_MS,
        });
      }
      return failResult;
    } catch {
      return {
        ok: false,
        newToken: null,
        shouldClearAuth: false,
        setCookies: [],
      };
    } finally {
      inflightRefreshes.delete(params.cacheKey);
    }
  })();

  inflightRefreshes.set(params.cacheKey, refreshPromise);
  return refreshPromise;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const forwardedProto = (request.headers.get("x-forwarded-proto") || "").toLowerCase();
  const isHttps =
    request.nextUrl.protocol === "https:" || forwardedProto.includes("https");
  const requestHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host
  )
    .split(",")[0]
    .trim();
  const isSameOriginApi = isSameApiHost(API_BASE_URL, requestHost);
  const isPrefetch = isPrefetchRequest(request);

  // Static files and internal routes bypass
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/public") ||
    pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot)$/i)
  ) {
    return NextResponse.next();
  }

  // 1. Support ?auth= query param token (e.g. social login callback)
  const cookieToken = request.cookies.get("accessToken")?.value || null;
  const tokenQuery = request.nextUrl.searchParams.get("auth");
  let currentToken = cookieToken;
  let tokenFromQuery: string | null = null;

  if (tokenQuery) {
    try {
      const decoded = JSON.parse(atob(tokenQuery));
      if (decoded?.token) {
        currentToken = decoded.token;
        tokenFromQuery = decoded.token;
      }
    } catch {
      // ignore
    }
  }

  let payload = currentToken ? parseJwtPayload(currentToken) : null;
  let expired = isTokenExpired(payload);
  let refreshedSetCookies: string[] = [];
  let shouldClearAuth = false;

  // Never mutate or rotate auth tokens during speculative background link prefetches.
  if (isPrefetch && (!currentToken || !payload || expired)) {
    return new NextResponse(null, { status: 204 });
  }

  // 2. Silent Refresh: Only trigger on actual navigations, deduplicated per token/session.
  // Across separate API/frontend hosts, only refresh using an expired Bearer token (never stale frontend cookies).
  const refreshCookieVal = request.cookies.get("mu_refresh_token")?.value;
  const hasRefreshCookie = Boolean(refreshCookieVal);
  const shouldAttemptRefresh =
    Boolean(currentToken && expired) ||
    Boolean(isSameOriginApi && !currentToken && hasRefreshCookie);

  if (shouldAttemptRefresh) {
    const cacheKey = isSameOriginApi
      ? `same:${refreshCookieVal || ""}:${currentToken || ""}`
      : `bearer:${currentToken || ""}`;

    const refreshResult = await performDeduplicatedRefresh({
      cacheKey,
      currentToken,
      cookieHeader: request.headers.get("cookie"),
      isSameOriginApi,
      clientIp:
        request.headers.get("cf-connecting-ip") ||
        request.headers.get("x-forwarded-for") ||
        request.headers.get("x-real-ip"),
      clientUserAgent: request.headers.get("user-agent"),
    });

    refreshedSetCookies = refreshResult.setCookies;

    if (refreshResult.ok && refreshResult.newToken) {
      currentToken = refreshResult.newToken;
      tokenFromQuery = refreshResult.newToken;
      payload = parseJwtPayload(refreshResult.newToken);
      expired = false;
    } else if (refreshResult.shouldClearAuth) {
      currentToken = null;
      payload = null;
      expired = false;
      shouldClearAuth = true;
    }
  }

  const isValidToken = Boolean(currentToken && payload && !expired);
  const userRole = isValidToken ? payload?.role || "user" : null;
  const isAdmin = userRole === "admin" || userRole === "super-admin";

  // Header propagation for downstream Server Components
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-current-path", pathname);
  const segments = pathname.split("/").filter(Boolean);
  const lastParam = segments.length > 0 ? segments[segments.length - 1] : "";
  requestHeaders.set("x-current-params", lastParam);
  if (tokenFromQuery && currentToken) {
    requestHeaders.set(
      "cookie",
      buildUpdatedCookieHeader(request.headers.get("cookie"), {
        accessToken: currentToken,
        accessTokenIssuedAt: Date.now().toString(),
      }),
    );
  }

  const attachCookiesToResponse = (response: NextResponse) => {
    if (shouldClearAuth) {
      response = clearAuthCookie(response);
    } else if (tokenFromQuery && currentToken) {
      response = setAuthCookie(response, currentToken, isHttps);
    }

    if (!isSameOriginApi && hasRefreshCookie) {
      // Clean up any legacy host-only mu_refresh_token copied onto the frontend origin
      // so stale cookies cannot persist across logins or domain/server migrations.
      response.cookies.delete("mu_refresh_token");
    }

    for (const sc of refreshedSetCookies) {
      response.headers.append("set-cookie", sc);
    }
    return response;
  };

  // Strip ?auth= token from URL immediately via clean redirect so JWT never stays in browser history/Referrer
  if (tokenQuery && tokenFromQuery && currentToken) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("auth");
    return attachCookiesToResponse(NextResponse.redirect(cleanUrl));
  }

  const createNextResponse = () => {
    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
    return attachCookiesToResponse(response);
  };

  const createRedirect = (target: URL) =>
    attachCookiesToResponse(NextResponse.redirect(target));

  const isPublicPath = PUBLIC_PATHS.some((path) =>
    path === "/"
      ? pathname === "/"
      : pathname === path || pathname.startsWith(`${path}/`)
  );

  // -------------------------------------------------------------
  // ROOT / LANDING PAGE GUARD (/)
  // -------------------------------------------------------------
  if (pathname === "/") {
    if (isValidToken && currentToken) {
      if (isAdmin) {
        return createRedirect(new URL("/dashboard", request.url));
      }
      const status = await resolveOnboardingStatus(currentToken);
      if (!status.valid) {
        return clearAuthCookie(createNextResponse());
      }
      return createRedirect(
        new URL(
          status.isOnboarded === false ? "/onboarding" : "/mu/home",
          request.url,
        ),
      );
    }
    return createNextResponse();
  }

  // -------------------------------------------------------------
  // ADMIN ROUTES GUARD (/dashboard, /dashboard/*)
  // -------------------------------------------------------------
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    if (!isValidToken) {
      return createRedirect(new URL("/admin/login", request.url));
    }

    if (!isAdmin) {
      return createRedirect(new URL("/mu/home", request.url));
    }

    return createNextResponse();
  }

  // -------------------------------------------------------------
  // ADMIN LOGIN PAGE GUARD (/admin/login)
  // -------------------------------------------------------------
  if (pathname === "/admin/login") {
    if (isValidToken && isAdmin) {
      return createRedirect(new URL("/dashboard", request.url));
    }
    return createNextResponse();
  }

  // -------------------------------------------------------------
  // PUBLIC AUTH ROUTES (/login, /sign-up)
  // -------------------------------------------------------------
  if (pathname === "/login" || pathname === "/sign-up") {
    if (isValidToken && currentToken) {
      if (isAdmin) {
        return createRedirect(new URL("/dashboard", request.url));
      }
      const status = await resolveOnboardingStatus(currentToken);
      if (!status.valid) {
        return clearAuthCookie(createNextResponse());
      }
      return createRedirect(
        new URL(
          status.isOnboarded === false ? "/onboarding" : "/mu/home",
          request.url,
        ),
      );
    }
    return createNextResponse();
  }

  // -------------------------------------------------------------
  // USER PROTECTED ROUTES (/mu, /mu/*)
  // -------------------------------------------------------------
  if (pathname === "/mu" || pathname.startsWith("/mu/")) {
    if (!isValidToken || !currentToken) {
      return clearAuthCookie(createRedirect(new URL("/login", request.url)));
    }

    if (isAdmin) {
      return createRedirect(new URL("/dashboard", request.url));
    }

    const status = await resolveOnboardingStatus(currentToken);
    if (!status.valid) {
      return clearAuthCookie(createRedirect(new URL("/login", request.url)));
    }

    if (status.isOnboarded === false) {
      return createRedirect(new URL("/onboarding", request.url));
    }

    return createNextResponse();
  }

  // -------------------------------------------------------------
  // ONBOARDING ROUTES GUARD (/onboarding, /onboarding/*)
  // -------------------------------------------------------------
  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) {
    if (!isValidToken || !currentToken) {
      return clearAuthCookie(createRedirect(new URL("/login", request.url)));
    }

    if (isAdmin) {
      return createRedirect(new URL("/dashboard", request.url));
    }

    const status = await resolveOnboardingStatus(currentToken);
    if (!status.valid) {
      return clearAuthCookie(createRedirect(new URL("/login", request.url)));
    }

    if (status.isOnboarded === true) {
      return createRedirect(new URL("/mu/home", request.url));
    }

    return createNextResponse();
  }

  // -------------------------------------------------------------
  // CATCH-ALL UNPROTECTED PRIVATE ROUTES
  // -------------------------------------------------------------
  if (!isPublicPath) {
    if (!isValidToken || !currentToken) {
      return clearAuthCookie(createRedirect(new URL("/login", request.url)));
    }

    if (!isAdmin) {
      const status = await resolveOnboardingStatus(currentToken);
      if (!status.valid) {
        return clearAuthCookie(createRedirect(new URL("/login", request.url)));
      }
      if (status.isOnboarded === false) {
        return createRedirect(new URL("/onboarding", request.url));
      }
    }
  }

  return createNextResponse();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

import axios from "axios";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import {
  NormalizedApiError,
  normalizeApiError,
} from "@/lib/api/errorNormalizer";
import {
  AUTH_ERROR_CODES,
  ENV_URLS,
  HTTP_CONFIG,
  TOKEN_CONSTANTS,
} from "@/constants/constant";
import type { User } from "@/types/models";

export interface RefreshTokenResponse {
  success: boolean;
  message: string;
  user: User;
  accessTokenExpiresAt: string;
  accessTokenExpiresIn: number;
}

type AuthBroadcastMessage =
  | { type: "refreshed"; expiresAt: string }
  | { type: "expired" };

let inFlightRefresh: Promise<RefreshTokenResponse | null> | null = null;
let refreshTimerId: number | null = null;
let currentExpiresAtMs: number | null = null;
let lastRefreshedAtMs = 0;
let broadcastChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(TOKEN_CONSTANTS.REFRESH_CHANNEL_NAME);
  }
  return broadcastChannel;
}

function postAuthEvent(message: AuthBroadcastMessage): void {
  try {
    getChannel()?.postMessage(message);
  } catch {
    // Ignore closed/unsupported channel errors
  }
}

export function isConcurrentRefreshError(error: unknown): boolean {
  const payload = normalizeApiError(error);
  return (
    payload.status === 409 &&
    payload.code === AUTH_ERROR_CODES.CONCURRENT_REFRESH
  );
}

/**
 * Distinguishes real authentication rejections (401/403 or revoked/expired codes)
 * from transient network or 5xx errors so temporary outages do not log users out.
 */
export function isAuthRejection(error: unknown): boolean {
  const payload = normalizeApiError(error);
  if (payload.status === 401 || payload.status === 403) return true;
  if (!payload.code) return false;
  return (
    payload.code === AUTH_ERROR_CODES.REFRESH_MISSING ||
    payload.code === AUTH_ERROR_CODES.REFRESH_INVALID ||
    payload.code === AUTH_ERROR_CODES.REFRESH_REVOKED ||
    payload.code === AUTH_ERROR_CODES.REFRESH_REUSED ||
    payload.code === AUTH_ERROR_CODES.REFRESH_EXPIRED ||
    payload.code === AUTH_ERROR_CODES.USER_NOT_FOUND
  );
}

export function clearScheduledRefresh(): void {
  if (refreshTimerId !== null) {
    window.clearTimeout(refreshTimerId);
    refreshTimerId = null;
  }
  currentExpiresAtMs = null;
}

export function scheduleProactiveRefresh(expiresAtIso?: string): void {
  if (typeof window === "undefined") return;
  clearScheduledRefresh();

  const parsedMs = expiresAtIso ? new Date(expiresAtIso).getTime() : NaN;
  const targetExpiresAtMs = Number.isFinite(parsedMs)
    ? parsedMs
    : Date.now() + TOKEN_CONSTANTS.ACCESS_TOKEN_TTL_MS;

  currentExpiresAtMs = targetExpiresAtMs;

  const rawDelay =
    targetExpiresAtMs - Date.now() - TOKEN_CONSTANTS.PROACTIVE_REFRESH_BUFFER_MS;
  const delayMs = Math.max(rawDelay, TOKEN_CONSTANTS.MIN_REFRESH_DELAY_MS);

  refreshTimerId = window.setTimeout(() => {
    refreshTimerId = null;
    void refreshAccessToken().catch((err) => {
      if (isAuthRejection(err)) {
        emitSessionExpired();
      }
    });
  }, delayMs);
}

function emitSessionExpired(broadcast = true): void {
  clearScheduledRefresh();
  if (broadcast) {
    postAuthEvent({ type: "expired" });
  }
  window.dispatchEvent(new CustomEvent(HTTP_CONFIG.SESSION_EXPIRED_EVENT));
}

export function broadcastSessionExpired(): void {
  clearScheduledRefresh();
  postAuthEvent({ type: "expired" });
}

async function performRefreshRequest(): Promise<RefreshTokenResponse | null> {
  const response = await axios.post<RefreshTokenResponse>(
    `${ENV_URLS.API_BASE}${API_ENDPOINTS.AUTH.REFRESH}`,
    {},
    {
      withCredentials: true,
      timeout: HTTP_CONFIG.REFRESH_TIMEOUT_MS,
      headers: { Accept: "application/json" },
    }
  );

  const data = response.data;
  lastRefreshedAtMs = Date.now();
  scheduleProactiveRefresh(data.accessTokenExpiresAt);
  postAuthEvent({ type: "refreshed", expiresAt: data.accessTokenExpiresAt });
  return data;
}

async function runWithCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(TOKEN_CONSTANTS.REFRESH_LOCK_NAME, task);
  }
  return task();
}

/**
 * Single-flight + cross-tab serialized refresh token call.
 * Returns `null` if a sibling tab already refreshed just moments ago.
 */
export function refreshAccessToken(): Promise<RefreshTokenResponse | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const startedAt = Date.now();

  inFlightRefresh = runWithCrossTabLock(async () => {
    // Another tab completed a refresh while we waited for the lock.
    if (lastRefreshedAtMs >= startedAt) {
      return null;
    }

    try {
      return await performRefreshRequest();
    } catch (error) {
      if (isConcurrentRefreshError(error)) {
        await new Promise((resolve) =>
          window.setTimeout(
            resolve,
            TOKEN_CONSTANTS.CONCURRENT_REFRESH_RETRY_DELAY_MS
          )
        );
        return null;
      }
      throw new NormalizedApiError(normalizeApiError(error));
    }
  }).finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

/**
 * Keeps proactive refresh aligned across sleeping/background tabs and sibling browser tabs.
 */
export function bindTokenRefreshListeners(onExternalExpired: () => void): () => void {
  const handleVisibility = () => {
    if (document.visibilityState !== "visible") return;
    if (!currentExpiresAtMs) return;

    const remainingMs = currentExpiresAtMs - Date.now();
    if (remainingMs <= TOKEN_CONSTANTS.PROACTIVE_REFRESH_BUFFER_MS) {
      void refreshAccessToken().catch((err) => {
        if (isAuthRejection(err)) {
          emitSessionExpired();
        }
      });
    }
  };

  const handleBroadcast = (event: MessageEvent<AuthBroadcastMessage>) => {
    const data = event.data;
    if (!data) return;

    if (data.type === "refreshed") {
      lastRefreshedAtMs = Date.now();
      scheduleProactiveRefresh(data.expiresAt);
      return;
    }

    if (data.type === "expired") {
      clearScheduledRefresh();
      onExternalExpired();
    }
  };

  const channel = getChannel();
  document.addEventListener("visibilitychange", handleVisibility);
  channel?.addEventListener("message", handleBroadcast);

  return () => {
    document.removeEventListener("visibilitychange", handleVisibility);
    channel?.removeEventListener("message", handleBroadcast);
  };
}

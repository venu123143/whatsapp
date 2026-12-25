import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { API_ENDPOINTS, NO_REFRESH_ENDPOINTS } from "@/lib/api/endpoints";
import { NormalizedApiError, normalizeApiError } from "@/lib/api/errorNormalizer";
import {
  isAuthRejection,
  isConcurrentRefreshError,
  refreshAccessToken,
  scheduleProactiveRefresh,
} from "@/lib/auth/tokenRefreshManager";
import { ENV_URLS, HTTP_CONFIG, STORAGE_KEYS } from "@/constants/constant";

export const API_BASE_URL = ENV_URLS.API_BASE;
export const SESSION_EXPIRED_EVENT = HTTP_CONFIG.SESSION_EXPIRED_EVENT;

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

export function readOtpSessionId(): string | null {
  try {
    return (
      sessionStorage.getItem(STORAGE_KEYS.OTP_SESSION_ID) ??
      localStorage.getItem(STORAGE_KEYS.LEGACY_SESSION_ID)
    );
  } catch {
    return null;
  }
}

export function writeOtpSessionId(sessionId: string | null): void {
  try {
    if (sessionId) {
      sessionStorage.setItem(STORAGE_KEYS.OTP_SESSION_ID, sessionId);
      localStorage.setItem(STORAGE_KEYS.LEGACY_SESSION_ID, sessionId);
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.OTP_SESSION_ID);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_SESSION_ID);
    }
  } catch {
    // Ignore storage unavailability
  }
}

const axiosClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: HTTP_CONFIG.DEFAULT_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

export function refreshSession(): Promise<void> {
  return refreshAccessToken().then(() => undefined);
}

axiosClient.interceptors.request.use((config) => {
  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }

  if (config.url?.includes(API_ENDPOINTS.AUTH.VERIFY_OTP)) {
    const otpSessionId = readOtpSessionId();
    if (otpSessionId && config.headers) {
      config.headers.set(HTTP_CONFIG.OTP_SESSION_HEADER, otpSessionId);
    }
  }

  return config;
});

axiosClient.interceptors.response.use(
  (response) => {
    const headerSessionId =
      (response.headers[HTTP_CONFIG.OTP_SESSION_HEADER] as string | undefined) ??
      (response.headers["sessionId"] as string | undefined);
    if (headerSessionId) {
      writeOtpSessionId(headerSessionId);
    }

    const body = response.data as { accessTokenExpiresAt?: string } | undefined;
    if (body?.accessTokenExpiresAt) {
      scheduleProactiveRefresh(body.accessTokenExpiresAt);
    }

    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const isExcludedFromRefresh = NO_REFRESH_ENDPOINTS.some((endpoint) =>
      originalRequest?.url?.includes(endpoint)
    );

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isExcludedFromRefresh
    ) {
      originalRequest._retry = true;
      try {
        await refreshAccessToken();
        return await axiosClient(originalRequest);
      } catch (refreshErr) {
        if (isConcurrentRefreshError(refreshErr)) {
          return await axiosClient(originalRequest);
        }
        if (isAuthRejection(refreshErr)) {
          window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        }
        return Promise.reject(
          new NormalizedApiError(normalizeApiError(refreshErr))
        );
      }
    }

    return Promise.reject(new NormalizedApiError(normalizeApiError(error)));
  }
);

export const httpClient = {
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await axiosClient.get<T>(url, config);
    return response.data;
  },
  async post<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await axiosClient.post<T>(url, body, config);
    return response.data;
  },
  async put<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await axiosClient.put<T>(url, body, config);
    return response.data;
  },
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await axiosClient.delete<T>(url, config);
    return response.data;
  },
};

export default axiosClient;

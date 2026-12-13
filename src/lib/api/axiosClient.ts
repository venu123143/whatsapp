import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { API_ENDPOINTS, NO_REFRESH_ENDPOINTS } from "@/lib/api/endpoints";
import { NormalizedApiError, normalizeApiError } from "@/lib/api/errorNormalizer";

export const API_BASE_URL =
  (import.meta.env.VITE_API_CLIENT_URL as string | undefined) ??
  "http://localhost:5052/api";

/** Dispatched on `window` when the 45-day refresh token is invalid or expired. */
export const SESSION_EXPIRED_EVENT = "auth:session-expired";

const OTP_SESSION_STORAGE_KEY = "whatsapp_otp_session_id";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

export function readOtpSessionId(): string | null {
  try {
    return sessionStorage.getItem(OTP_SESSION_STORAGE_KEY) ?? localStorage.getItem("sessionId");
  } catch {
    return null;
  }
}

export function writeOtpSessionId(sessionId: string | null): void {
  try {
    if (sessionId) {
      sessionStorage.setItem(OTP_SESSION_STORAGE_KEY, sessionId);
      localStorage.setItem("sessionId", sessionId);
    } else {
      sessionStorage.removeItem(OTP_SESSION_STORAGE_KEY);
      localStorage.removeItem("sessionId");
    }
  } catch {
    // Ignore storage unavailability
  }
}

/**
 * Single Global Axios Client used by 100% of frontend API services.
 * Cookies (`accessToken` + `refreshToken`) are httpOnly and managed via `withCredentials: true`.
 */
const axiosClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25_000,
  headers: {
    Accept: "application/json",
  },
});

let activeRefreshPromise: Promise<void> | null = null;

/**
 * Single-flight refresh rotation shared across both HTTP 401s and Socket.IO handshake auth failures.
 */
export function refreshSession(): Promise<void> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = axios
      .post(
        `${API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
        {},
        { withCredentials: true, timeout: 15_000 }
      )
      .then(() => undefined)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }
  return activeRefreshPromise;
}

axiosClient.interceptors.request.use((config) => {
  // Let browser compute boundary automatically for multipart uploads
  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }

  // Attach temporary OTP session ID header during OTP verification
  if (config.url?.includes(API_ENDPOINTS.AUTH.VERIFY_OTP)) {
    const otpSessionId = readOtpSessionId();
    if (otpSessionId && config.headers) {
      config.headers.set("sessionid", otpSessionId);
    }
  }

  return config;
});

axiosClient.interceptors.response.use(
  (response) => {
    // Capture OTP session header automatically from /users/sendotp
    const headerSessionId =
      (response.headers["sessionid"] as string | undefined) ??
      (response.headers["sessionId"] as string | undefined);
    if (headerSessionId) {
      writeOtpSessionId(headerSessionId);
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
        await refreshSession();
        return await axiosClient(originalRequest);
      } catch (refreshErr) {
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        return Promise.reject(new NormalizedApiError(normalizeApiError(refreshErr)));
      }
    }

    return Promise.reject(new NormalizedApiError(normalizeApiError(error)));
  }
);

/** Typed convenience wrapper ensuring every API service goes through `axiosClient`. */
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

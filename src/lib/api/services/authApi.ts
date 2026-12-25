import { httpClient, writeOtpSessionId } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import {
  refreshAccessToken,
  type RefreshTokenResponse,
} from "@/lib/auth/tokenRefreshManager";
import type { User } from "@/types/models";

const USER_CACHE_KEY = "user";

export function readCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    localStorage.removeItem(USER_CACHE_KEY);
    return null;
  }
}

export function writeCachedUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      clearCachedUser();
    }
  } catch {
    // Ignore storage failures
  }
}

export function clearCachedUser(): void {
  try {
    localStorage.removeItem(USER_CACHE_KEY);
    localStorage.removeItem("token");
    writeOtpSessionId(null);
  } catch {
    // Ignore storage failures
  }
}

export interface SendOtpResponse {
  success: boolean;
  message: string;
}

export interface VerifyOtpResponse {
  user: User;
  success: boolean;
  message: string;
  accessTokenExpiresAt?: string;
  accessTokenExpiresIn?: number;
}

export interface MeResponse {
  user: User;
  success: boolean;
  accessTokenExpiresAt?: string;
  accessTokenExpiresIn?: number;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export type { RefreshTokenResponse };

export const authApi = {
  sendOtp(mobile: string, signal?: AbortSignal) {
    return httpClient.post<SendOtpResponse>(
      API_ENDPOINTS.AUTH.SEND_OTP,
      { mobile },
      { signal }
    );
  },

  async verifyOtp(otpDigits: string[], signal?: AbortSignal) {
    const result = await httpClient.post<VerifyOtpResponse>(
      API_ENDPOINTS.AUTH.VERIFY_OTP,
      { otp: otpDigits },
      { signal }
    );
    writeOtpSessionId(null);
    return result;
  },

  async getMe(signal?: AbortSignal): Promise<User> {
    const result = await httpClient.get<MeResponse>(API_ENDPOINTS.AUTH.ME, {
      signal,
    });
    return result.user;
  },

  refresh() {
    return refreshAccessToken();
  },

  logout() {
    return httpClient.post<LogoutResponse>(API_ENDPOINTS.AUTH.LOGOUT);
  },

  logoutAllDevices() {
    return httpClient.post<LogoutResponse>(API_ENDPOINTS.AUTH.LOGOUT_ALL);
  },
};

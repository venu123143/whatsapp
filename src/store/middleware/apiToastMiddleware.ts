import {
  isFulfilled,
  isRejectedWithValue,
  type Middleware,
} from "@reduxjs/toolkit";
import { toast } from "sonner";
import { getThunkToastConfig } from "@/store/createAppThunk";
import { sessionExpired } from "@/store/slices/authSlice";
import type { ApiErrorPayload } from "@/types/models";

function extractActionPrefix(type: string): string {
  return type.replace(/\/(pending|fulfilled|rejected)$/, "");
}

/**
 * Global Redux Middleware #2:
 * Centralizes all API success/error notifications (shadcn Sonner) and unrecoverable 401 session resets.
 * Reducers stay 100% pure with zero `toast()` calls.
 */
export const apiToastMiddleware: Middleware = (storeApi) => (next) => (action) => {
  const result = next(action);

  if (isFulfilled(action)) {
    const prefix = extractActionPrefix(action.type);
    const config = getThunkToastConfig(prefix);
    if (config?.success) {
      const payloadObj = action.payload as { message?: string } | undefined;
      const msg =
        config.success === "server"
          ? payloadObj?.message
          : config.success;
      if (msg) {
        toast.success(msg);
      }
    }
  } else if (isRejectedWithValue(action)) {
    const prefix = extractActionPrefix(action.type);
    const config = getThunkToastConfig(prefix);
    const payload = action.payload as ApiErrorPayload | undefined;

    if (payload?.code === "REQUEST_CANCELLED") {
      return result;
    }

    // If an authenticated endpoint failed with 401 even after refresh, drop session cleanly
    if (
      payload?.status === 401 &&
      prefix !== "auth/sendOtp" &&
      prefix !== "auth/verifyOtp"
    ) {
      storeApi.dispatch(sessionExpired());
    }

    if (config?.showError !== false && payload?.message) {
      if (payload.title && payload.title !== "Error") {
        toast.error(payload.title, { description: payload.message });
      } else {
        toast.error(payload.message);
      }
    }
  }

  return result;
};

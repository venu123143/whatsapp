import {
  isFulfilled,
  isPending,
  isRejected,
  type Middleware,
} from "@reduxjs/toolkit";
import {
  trackRequestFulfilled,
  trackRequestPending,
  trackRequestRejected,
} from "@/store/slices/networkSlice";
import type { ApiErrorPayload } from "@/types/models";

function extractActionPrefix(type: string): string {
  return type.replace(/\/(pending|fulfilled|rejected)$/, "");
}

/**
 * Global Redux Middleware #1:
 * Automatically tracks loading and error states for every `createAsyncThunk`
 * so slices never duplicate `isLoading`, `isError`, or `message` boilerplate.
 */
export const apiLifecycleMiddleware: Middleware = (storeApi) => (next) => (action) => {
  const result = next(action);

  if (isPending(action)) {
    storeApi.dispatch(trackRequestPending(extractActionPrefix(action.type)));
  } else if (isFulfilled(action)) {
    storeApi.dispatch(trackRequestFulfilled(extractActionPrefix(action.type)));
  } else if (isRejected(action)) {
    const prefix = extractActionPrefix(action.type);
    const payload = action.payload as ApiErrorPayload | undefined;
    const isCancelled =
      action.meta?.aborted || payload?.code === "REQUEST_CANCELLED";
    storeApi.dispatch(
      trackRequestRejected({
        key: prefix,
        message: isCancelled
          ? null
          : payload?.message ?? action.error?.message ?? "Request failed",
      })
    );
  }

  return result;
};

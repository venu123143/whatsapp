import { createAsyncThunk } from "@reduxjs/toolkit";
import { normalizeApiError } from "@/lib/api/errorNormalizer";
import type { ApiErrorPayload } from "@/types/models";

export interface ThunkToastConfig {
  /** Message shown on fulfilled, or `"server"` to read `payload.message`. Omit for no success toast. */
  success?: string | "server";
  /** Show an error toast when rejected (defaults to `true`). Set `false` for silent background checks like `/users/me`. */
  showError?: boolean;
}

const thunkToastRegistry = new Map<string, ThunkToastConfig>();

export function getThunkToastConfig(typePrefix: string): ThunkToastConfig | undefined {
  return thunkToastRegistry.get(typePrefix);
}

/**
 * Typed async thunk factory that:
 * 1. Normalizes all API errors from `axiosClient` into `ApiErrorPayload`
 * 2. Registers declarative toast rules for `apiToastMiddleware` (keeping reducers 100% pure)
 */
export function createApiThunk<Returned, ThunkArg = void>(
  typePrefix: string,
  payloadCreator: (
    arg: ThunkArg,
    context: { signal: AbortSignal }
  ) => Promise<Returned>,
  toastConfig: ThunkToastConfig = { showError: true }
) {
  thunkToastRegistry.set(typePrefix, toastConfig);

  return createAsyncThunk<
    Returned,
    ThunkArg,
    { rejectValue: ApiErrorPayload }
  >(typePrefix, async (arg, thunkAPI) => {
    try {
      return await payloadCreator(arg, { signal: thunkAPI.signal });
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeApiError(error));
    }
  });
}

import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { clearCachedUser, writeCachedUser } from "@/lib/api/services/authApi";
import {
  broadcastSessionExpired,
  clearScheduledRefresh,
  scheduleProactiveRefresh,
} from "@/lib/auth/tokenRefreshManager";
import { queryClient } from "@/lib/query/queryClient";
import { queryKeys } from "@/lib/query/queryKeys";
import {
  logoutAllDevicesThunk,
  logoutThunk,
  sessionExpired,
  setSessionFailed,
  setSessionResolved,
  updateUserProfileThunk,
  uploadUserAvatarThunk,
  verifyOtpThunk,
} from "@/store/slices/authSlice";
import { resetCallsState } from "@/store/slices/callsSlice";
import { resetChatState } from "@/store/slices/chatSlice";
import { resetUiState } from "@/store/slices/uiSlice";

/**
 * Global Redux Middleware #3:
 * Reactive listener middleware that keeps localStorage profile cache, React Query session cache,
 * and proactive token refresh timer synchronized, and resets domain slices on sign-out.
 */
export const sessionListenerMiddleware = createListenerMiddleware();

sessionListenerMiddleware.startListening({
  actionCreator: setSessionResolved,
  effect: (action) => {
    writeCachedUser(action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: updateUserProfileThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload);
    queryClient.setQueryData(queryKeys.auth.me(), action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: uploadUserAvatarThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload);
    queryClient.setQueryData(queryKeys.auth.me(), action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: verifyOtpThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload.user);
    queryClient.setQueryData(queryKeys.auth.me(), action.payload.user);
    scheduleProactiveRefresh(action.payload.accessTokenExpiresAt);
  },
});

sessionListenerMiddleware.startListening({
  matcher: isAnyOf(
    setSessionFailed,
    logoutThunk.fulfilled,
    logoutThunk.rejected,
    logoutAllDevicesThunk.fulfilled,
    sessionExpired
  ),
  effect: (action, listenerApi) => {
    clearCachedUser();
    if (setSessionFailed.match(action)) {
      clearScheduledRefresh();
      return;
    }

    if (
      logoutThunk.fulfilled.match(action) ||
      logoutThunk.rejected.match(action) ||
      logoutAllDevicesThunk.fulfilled.match(action)
    ) {
      broadcastSessionExpired();
    } else {
      clearScheduledRefresh();
    }

    queryClient.clear();
    listenerApi.dispatch(resetChatState());
    listenerApi.dispatch(resetCallsState());
    listenerApi.dispatch(resetUiState());
  },
});

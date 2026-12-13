import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { clearCachedUser, writeCachedUser } from "@/lib/api/services/authApi";
import {
  loadSession,
  logoutAllDevicesThunk,
  logoutThunk,
  sessionExpired,
  updateUserProfileThunk,
  uploadUserAvatarThunk,
  verifyOtpThunk,
} from "@/store/slices/authSlice";
import { resetCallsState } from "@/store/slices/callsSlice";
import { resetChatState } from "@/store/slices/chatSlice";
import { resetUiState } from "@/store/slices/uiSlice";

/**
 * Global Redux Middleware #3:
 * Reactive listener middleware that synchronizes localStorage profile cache and resets domain slices on sign-out.
 */
export const sessionListenerMiddleware = createListenerMiddleware();

sessionListenerMiddleware.startListening({
  actionCreator: loadSession.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: updateUserProfileThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: uploadUserAvatarThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload);
  },
});

sessionListenerMiddleware.startListening({
  actionCreator: verifyOtpThunk.fulfilled,
  effect: (action) => {
    writeCachedUser(action.payload.user);
  },
});

sessionListenerMiddleware.startListening({
  matcher: isAnyOf(
    loadSession.rejected,
    logoutThunk.fulfilled,
    logoutThunk.rejected,
    logoutAllDevicesThunk.fulfilled,
    sessionExpired
  ),
  effect: (action, listenerApi) => {
    clearCachedUser();
    if (!loadSession.rejected.match(action)) {
      listenerApi.dispatch(resetChatState());
      listenerApi.dispatch(resetCallsState());
      listenerApi.dispatch(resetUiState());
    }
  },
});

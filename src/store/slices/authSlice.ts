import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  authApi,
  readCachedUser,
  type LogoutResponse,
  type SendOtpResponse,
  type VerifyOtpResponse,
} from "@/lib/api/services/authApi";
import { usersApi, type UpdateUserPayload } from "@/lib/api/services/usersApi";
import { createApiThunk } from "@/store/createAppThunk";
import type { CallType, User } from "@/types/models";

export interface IncomingCallSignal {
  roomId: string | null;
  callId: string | null;
  callType: CallType;
  callerName?: string;
  callerProfile?: string;
  active: boolean;
}

export interface AuthState {
  user: User | null;
  /** True once `/users/me` has resolved or rejected on initial boot. */
  bootstrapped: boolean;
  incomingCall: IncomingCallSignal;
}

const EMPTY_INCOMING_CALL: IncomingCallSignal = {
  roomId: null,
  callId: null,
  callType: "video_call",
  active: false,
};

const initialState: AuthState = {
  user: readCachedUser(),
  bootstrapped: false,
  incomingCall: EMPTY_INCOMING_CALL,
};

export const sendOtpThunk = createApiThunk<SendOtpResponse, string>(
  "auth/sendOtp",
  (mobile, { signal }) => authApi.sendOtp(mobile, signal),
  { success: "server", showError: true }
);

export const verifyOtpThunk = createApiThunk<VerifyOtpResponse, string[]>(
  "auth/verifyOtp",
  (otpDigits, { signal }) => authApi.verifyOtp(otpDigits, signal),
  { success: "Welcome to WhatsApp!", showError: true }
);

export const updateUserProfileThunk = createApiThunk<
  User,
  { id: string; payload: UpdateUserPayload }
>(
  "auth/updateUserProfile",
  ({ id, payload }, { signal }) => usersApi.updateUser(id, payload, signal),
  { success: "Profile updated", showError: true }
);

export const uploadUserAvatarThunk = createApiThunk<
  User,
  { id: string; file: File }
>(
  "auth/uploadUserAvatar",
  ({ id, file }, { signal }) => usersApi.uploadAvatar(id, file, signal),
  { success: "Profile photo updated", showError: true }
);

export const logoutThunk = createApiThunk<LogoutResponse>(
  "auth/logout",
  () => authApi.logout(),
  { success: "Signed out", showError: false }
);

export const logoutAllDevicesThunk = createApiThunk<LogoutResponse>(
  "auth/logoutAllDevices",
  () => authApi.logoutAllDevices(),
  { success: "Signed out from all devices", showError: true }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
    },
    setSessionResolved(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.bootstrapped = true;
    },
    setSessionFailed(state) {
      state.user = null;
      state.bootstrapped = true;
    },
    setIncomingCall(
      state,
      action: PayloadAction<Partial<IncomingCallSignal> & { active: boolean; roomId: string | null }>
    ) {
      state.incomingCall = {
        ...EMPTY_INCOMING_CALL,
        ...action.payload,
      };
    },
    sessionExpired(state) {
      state.user = null;
      state.bootstrapped = true;
      state.incomingCall = EMPTY_INCOMING_CALL;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(verifyOtpThunk.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.bootstrapped = true;
      })
      .addCase(updateUserProfileThunk.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(uploadUserAvatarThunk.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.incomingCall = EMPTY_INCOMING_CALL;
      })
      .addCase(logoutThunk.rejected, (state) => {
        state.user = null;
        state.incomingCall = EMPTY_INCOMING_CALL;
      })
      .addCase(logoutAllDevicesThunk.fulfilled, (state) => {
        state.user = null;
        state.incomingCall = EMPTY_INCOMING_CALL;
      });
  },
});

export const {
  setUser,
  setSessionResolved,
  setSessionFailed,
  setIncomingCall,
  sessionExpired,
} = authSlice.actions;
export default authSlice.reducer;

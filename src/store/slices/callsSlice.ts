import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  callsApi,
  type CallsListResponse,
  type CreateCallPayload,
  type CreateCallResponse,
  type UpdateCallPayload,
} from "@/lib/api/services/callsApi";
import { createApiThunk } from "@/store/createAppThunk";
import type { CallRecord } from "@/types/models";

export interface CallsState {
  liveCalls: CallRecord[];
  recentCalls: CallRecord[];
  isInCall: boolean;
  isConnectingCall: boolean;
  activeCallRoomId: string | null;
}

const initialState: CallsState = {
  liveCalls: [],
  recentCalls: [],
  isInCall: false,
  isConnectingCall: false,
  activeCallRoomId: null,
};

export const fetchLiveCallsThunk = createApiThunk<CallsListResponse>(
  "calls/fetchLiveCalls",
  (_arg, { signal }) => callsApi.getLiveCalls(signal),
  { showError: false }
);

export const fetchCallsHistoryThunk = createApiThunk<CallsListResponse>(
  "calls/fetchCallsHistory",
  (_arg, { signal }) => callsApi.getCallsHistory(signal),
  { showError: false }
);

export const createCallThunk = createApiThunk<
  CreateCallResponse,
  CreateCallPayload
>(
  "calls/createCall",
  (payload, { signal }) => callsApi.createCall(payload, signal),
  { success: "Call room created", showError: true }
);

export const updateCallThunk = createApiThunk<
  { message?: string; data?: CallRecord },
  { id: string; payload: UpdateCallPayload }
>(
  "calls/updateCall",
  ({ id, payload }) => callsApi.updateCall(id, payload),
  { showError: true }
);

const callsSlice = createSlice({
  name: "calls",
  initialState,
  reducers: {
    setIsInCall(state, action: PayloadAction<boolean>) {
      state.isInCall = action.payload;
      if (!action.payload) {
        state.isConnectingCall = false;
        state.activeCallRoomId = null;
      }
    },
    setIsConnectingCall(state, action: PayloadAction<boolean>) {
      state.isConnectingCall = action.payload;
    },
    setActiveCallRoomId(state, action: PayloadAction<string | null>) {
      state.activeCallRoomId = action.payload;
    },
    resetCallsState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLiveCallsThunk.fulfilled, (state, action) => {
        state.liveCalls = Array.isArray(action.payload?.data)
          ? action.payload.data
          : [];
      })
      .addCase(fetchCallsHistoryThunk.fulfilled, (state, action) => {
        state.recentCalls = Array.isArray(action.payload?.data)
          ? action.payload.data
          : [];
      })
      .addCase(createCallThunk.fulfilled, (state, action) => {
        if (action.payload?.data) {
          state.liveCalls = [action.payload.data, ...state.liveCalls];
        }
      });
  },
});

export const {
  setIsInCall,
  setIsConnectingCall,
  setActiveCallRoomId,
  resetCallsState,
} = callsSlice.actions;

export default callsSlice.reducer;

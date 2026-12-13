import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface NetworkState {
  pendingCounts: Record<string, number>;
  errors: Record<string, string | null>;
}

const initialState: NetworkState = {
  pendingCounts: {},
  errors: {},
};

const networkSlice = createSlice({
  name: "network",
  initialState,
  reducers: {
    trackRequestPending(state, action: PayloadAction<string>) {
      const key = action.payload;
      state.pendingCounts[key] = (state.pendingCounts[key] ?? 0) + 1;
      state.errors[key] = null;
    },
    trackRequestFulfilled(state, action: PayloadAction<string>) {
      const key = action.payload;
      const next = (state.pendingCounts[key] ?? 1) - 1;
      if (next <= 0) {
        delete state.pendingCounts[key];
      } else {
        state.pendingCounts[key] = next;
      }
      state.errors[key] = null;
    },
    trackRequestRejected(
      state,
      action: PayloadAction<{ key: string; message: string | null }>
    ) {
      const { key, message } = action.payload;
      const next = (state.pendingCounts[key] ?? 1) - 1;
      if (next <= 0) {
        delete state.pendingCounts[key];
      } else {
        state.pendingCounts[key] = next;
      }
      state.errors[key] = message;
    },
    clearActionError(state, action: PayloadAction<string>) {
      state.errors[action.payload] = null;
    },
  },
});

export const {
  trackRequestPending,
  trackRequestFulfilled,
  trackRequestRejected,
  clearActionError,
} = networkSlice.actions;

export default networkSlice.reducer;

import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { selectConnections } from "@/store/selectors/chat.selectors";

export const selectLiveCalls = (state: RootState) => state.calls.liveCalls;
export const selectRecentCalls = (state: RootState) => state.calls.recentCalls;
export const selectIsInCall = (state: RootState) => state.calls.isInCall;
export const selectIsConnectingCall = (state: RootState) =>
  state.calls.isConnectingCall;
export const selectActiveCallRoomId = (state: RootState) =>
  state.calls.activeCallRoomId;

export const selectActiveCallConnection = createSelector(
  [selectConnections, selectActiveCallRoomId],
  (connections, roomId) =>
    roomId ? connections.find((c) => c.room_id === roomId) ?? null : null
);

import type { RootState } from "@/store";

export const selectAuthState = (state: RootState) => state.auth;
export const selectCurrentUser = (state: RootState) => state.auth.user;
export const selectIsBootstrapped = (state: RootState) => state.auth.bootstrapped;
export const selectIncomingCall = (state: RootState) => state.auth.incomingCall;

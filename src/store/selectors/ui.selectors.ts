import type { RootState } from "@/store";

export const selectActiveSheet = (state: RootState) => state.ui.activeSheet;
export const selectCameraDialog = (state: RootState) => state.ui.cameraDialog;
export const selectLightbox = (state: RootState) => state.ui.lightbox;
export const selectIsVoiceRecording = (state: RootState) => state.ui.isVoiceRecording;
export const selectNotificationsEnabled = (state: RootState) =>
  state.ui.notificationsEnabled;

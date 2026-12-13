import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { LightboxItem } from "@/components/shared/MediaLightboxDialog";

export type SideSheetType =
  | "none"
  | "profile"
  | "new-chat"
  | "create-group"
  | "contact-info";

export type CameraTarget = "profile" | "chat" | "status";

export interface UiState {
  activeSheet: SideSheetType;
  isVoiceRecording: boolean;
  notificationsEnabled: boolean;
  cameraDialog: {
    open: boolean;
    target: CameraTarget;
  };
  lightbox: {
    open: boolean;
    items: LightboxItem[];
    initialIndex: number;
  };
}

const initialState: UiState = {
  activeSheet: "none",
  isVoiceRecording: false,
  notificationsEnabled: true,
  cameraDialog: {
    open: false,
    target: "profile",
  },
  lightbox: {
    open: false,
    items: [],
    initialIndex: 0,
  },
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setActiveSheet(state, action: PayloadAction<SideSheetType>) {
      state.activeSheet = action.payload;
    },
    setVoiceRecording(state, action: PayloadAction<boolean>) {
      state.isVoiceRecording = action.payload;
    },
    setNotificationsEnabled(state, action: PayloadAction<boolean>) {
      state.notificationsEnabled = action.payload;
    },
    openCameraDialog(state, action: PayloadAction<CameraTarget>) {
      state.cameraDialog = { open: true, target: action.payload };
    },
    closeCameraDialog(state) {
      state.cameraDialog.open = false;
    },
    openLightbox(
      state,
      action: PayloadAction<{ items: LightboxItem[]; initialIndex?: number }>
    ) {
      state.lightbox = {
        open: true,
        items: action.payload.items,
        initialIndex: action.payload.initialIndex ?? 0,
      };
    },
    closeLightbox(state) {
      state.lightbox.open = false;
    },
    resetUiState() {
      return initialState;
    },
  },
});

export const {
  setActiveSheet,
  setVoiceRecording,
  setNotificationsEnabled,
  openCameraDialog,
  closeCameraDialog,
  openLightbox,
  closeLightbox,
  resetUiState,
} = uiSlice.actions;

export default uiSlice.reducer;

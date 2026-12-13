import type { CameraTarget } from "@/store/slices/uiSlice";

export const UI_DEFAULTS = {
  LIST_SKELETON_ROWS: 8,
  SEARCH_DEBOUNCE_MS: 150,
  SIDE_SHEET_CLASSNAME: "p-0 flex flex-col w-full sm:max-w-md",
} as const;

export const CAMERA_DIALOG_TITLES: Record<CameraTarget, string> = {
  profile: "Take Profile Photo",
  status: "Capture Status Update",
  chat: "Send Camera Photo",
};

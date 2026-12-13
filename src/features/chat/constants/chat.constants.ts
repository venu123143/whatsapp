import { UI_DEFAULTS } from "@/lib/constants/ui.constants";
import type { ChatFilterTab } from "@/store/slices/chatSlice";

export const CHAT_UI_CONSTANTS = {
  SCROLL_UP_THRESHOLD_PX: 140,
  REPLY_HIGHLIGHT_DURATION_MS: 1_400,
  SEARCH_DEBOUNCE_MS: UI_DEFAULTS.SEARCH_DEBOUNCE_MS,
  SIDEBAR_SKELETON_ROWS: 8,
  UNREAD_BADGE_CAP: 99,
  EMOJI_PICKER_WIDTH: 320,
  EMOJI_PICKER_HEIGHT: 390,
  RESIZABLE_LAYOUT: {
    SIDEBAR_DEFAULT: 32,
    SIDEBAR_MIN: 24,
    SIDEBAR_MAX: 46,
    MAIN_DEFAULT: 68,
  },
} as const;

export const CHAT_MESSAGE_MARKERS = {
  DELETED_SUBSTRING: "This message is deleted",
  IMAGE_DEFAULT_TEXT: "image",
  AUDIO_DEFAULT_TEXT: "audio",
  URL_REGEX: /(https?:\/\/[^\s]+)/g,
} as const;

export const VOICE_VISUALIZER_CONFIG = {
  FFT_SIZE: 64,
  CANVAS_WIDTH: 150,
  CANVAS_HEIGHT: 28,
  BAR_COUNT: 24,
  BAR_WIDTH: 3,
  BAR_MIN_HEIGHT: 4,
  BAR_RADIUS: 2,
  BAR_COLOR: "#10b981",
  FALLBACK_AUDIO_MIME: "audio/webm",
} as const;

export const CHAT_FILTER_TABS: readonly {
  value: ChatFilterTab;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "groups", label: "Groups" },
] as const;

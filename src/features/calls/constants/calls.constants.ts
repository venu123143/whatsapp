export const CALLS_CONFIG = {
  RING_TIMEOUT_MS: 30_000,
  PIN_LENGTH: 4,
  MAX_TITLE_LENGTH: 80,
  MAX_VISIBLE_AVATARS: 4,
  RECORDER_MIME_TYPE: "video/webm",
  RECORDER_TIMESLICE_MS: 1_000,
  LIVE_SKELETON_ROWS: 5,
  HISTORY_SKELETON_ROWS: 6,
  DEFAULT_PEER_LABEL: "Participant",
} as const;

export const CALL_LAYOUTS = {
  SPOTLIGHT: "pip",
  GRID: "grid",
} as const;

export type CallLayout = (typeof CALL_LAYOUTS)[keyof typeof CALL_LAYOUTS];

export const CALL_LAYOUT_OPTIONS = [
  { value: CALL_LAYOUTS.SPOTLIGHT, label: "Spotlight" },
  { value: CALL_LAYOUTS.GRID, label: "Split Grid" },
] as const;

import { LockIcon, SparklesIcon, VideoIcon } from "lucide-react";
import type { ChatFilterTab } from "@/store/slices/chatSlice";
import type { CameraTarget } from "@/store/slices/uiSlice";
import type { StatusStory } from "@/types/models";

/* -------------------------------------------------------------------------- */
/* App & Storage Defaults                                                     */
/* -------------------------------------------------------------------------- */

export const APP_DEFAULTS = {
  COUNTRY_CODE: "+91",
  DEFAULT_ABOUT: "Hey there! I am using WhatsApp.",
  UNKNOWN_USER_LABEL: "Unknown User",
} as const;

export const STORAGE_KEYS = {
  THEME: "whatsapp-theme",
  CACHED_USER: "user",
  LEGACY_TOKEN: "token",
  OTP_SESSION_ID: "whatsapp_otp_session_id",
  LEGACY_SESSION_ID: "sessionId",
} as const;

/* -------------------------------------------------------------------------- */
/* Auth, Token TTLs & OTP Flow                                                */
/* -------------------------------------------------------------------------- */

export const ACCESS_TOKEN_TTL_MINUTES = 15;
export const REFRESH_TOKEN_TTL_DAYS = 30;

export const TOKEN_CONSTANTS = {
  ACCESS_TOKEN_TTL_MINUTES,
  ACCESS_TOKEN_TTL_SECONDS: ACCESS_TOKEN_TTL_MINUTES * 60,
  ACCESS_TOKEN_TTL_MS: ACCESS_TOKEN_TTL_MINUTES * 60 * 1000,
  REFRESH_TOKEN_TTL_DAYS,
  REFRESH_TOKEN_TTL_MS: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  /** Refresh silently 1 minute before access token expires. */
  PROACTIVE_REFRESH_BUFFER_MS: 60 * 1000,
  /** Never spin faster than 10 seconds between proactive refresh attempts. */
  MIN_REFRESH_DELAY_MS: 10 * 1000,
  CONCURRENT_REFRESH_RETRY_DELAY_MS: 250,
  REFRESH_LOCK_NAME: "whatsapp-auth-token-refresh",
  REFRESH_CHANNEL_NAME: "whatsapp-auth-events",
} as const;

export const AUTH_ERROR_CODES = {
  CONCURRENT_REFRESH: "REFRESH_TOKEN_CONCURRENT",
  REFRESH_MISSING: "REFRESH_TOKEN_MISSING",
  REFRESH_INVALID: "REFRESH_TOKEN_INVALID",
  REFRESH_REVOKED: "REFRESH_TOKEN_REVOKED",
  REFRESH_REUSED: "REFRESH_TOKEN_REUSED",
  REFRESH_EXPIRED: "REFRESH_TOKEN_EXPIRED",
  USER_NOT_FOUND: "USER_NOT_FOUND",
} as const;

export const AUTH_CONFIG = {
  COUNTRY_CODE: APP_DEFAULTS.COUNTRY_CODE,
  MOBILE_LENGTH: 10,
  OTP_LENGTH: 6,
  OTP_HALF_INDEX: 3,
  RESEND_COOLDOWN_SEC: 30,
  APP_VERSION_LABEL: "v2.0",
  INDIAN_MOBILE_REGEX: /^[6-9]\d{9}$/,
  SIX_DIGIT_OTP_REGEX: /^\d{6}$/,
} as const;

export const AUTH_FEATURE_HIGHLIGHTS = [
  {
    icon: LockIcon,
    title: "HttpOnly Token Rotation",
    description:
      "30-day rolling session security with zero tokens exposed to JavaScript.",
  },
  {
    icon: VideoIcon,
    title: "HD Peer-to-Peer Video",
    description:
      "Low-latency WebRTC video & voice calling with live DataChannel chat.",
  },
  {
    icon: SparklesIcon,
    title: "Voice Notes & Media",
    description:
      "Interactive audio waveforms, instant image sharing, and group rooms.",
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Network, HTTP & Socket.IO                                                  */
/* -------------------------------------------------------------------------- */

export const ENV_URLS = {
  API_BASE:
    (import.meta.env.VITE_API_CLIENT_URL as string | undefined) ??
    "http://localhost:5052/api",
  CHAT_SOCKET:
    (import.meta.env.VITE_API_SOCKET_URL as string | undefined) ??
    "http://localhost:5052/chat",
  CALLS_SOCKET:
    (import.meta.env.VITE_API_CALLS_URL as string | undefined) ??
    "http://localhost:5052/calls",
} as const;

export const HTTP_CONFIG = {
  DEFAULT_TIMEOUT_MS: 25_000,
  REFRESH_TIMEOUT_MS: 15_000,
  SESSION_EXPIRED_EVENT: "auth:session-expired",
  OTP_SESSION_HEADER: "sessionid",
} as const;

export const SOCKET_CONFIG = {
  CONNECT_TIMEOUT_MS: 10_000,
  INITIAL_RECONNECTION_ATTEMPTS: 5,
  RECONNECTION_DELAY_MS: 1_000,
  RECONNECTION_DELAY_MAX_MS: 10_000,
  AUTH_ERROR_CODE: "SOCKET_AUTH_FAILED",
} as const;

export const SOCKET_EVENTS = {
  CHAT: {
    JOIN_ROOM: "join_room",
    GET_ALL_MESSAGES: "get_all_messages",
    GET_ROOM_MESSAGES: "get_room_messages",
    SEND_MESSAGE: "send_message",
    RECEIVE_MESSAGE: "recieve_message",
    EDIT_MESSAGE: "edit_message",
    UPDATE_MESSAGE: "update_msg",
    DELETE_MESSAGE: "delete_message",
    DELETED_BROADCAST: "delete_msg",
    REACT_MESSAGE: "react_message",
    MESSAGE_REACTION: "message_reaction",
    MESSAGE_DELIVERED: "message_delivered",
    MESSAGE_DELIVERED_UPDATE: "message_delivered_update",
    CREATE_CONNECTION: "create_connection",
    NEW_CONNECTION: "new_connection",
    ONLINE_STATUS: "online_status",
    UPDATE_SEEN: "update_seen",
    UPDATE_VIEW: "update_view",
    TYPING_START: "typing_start",
    TYPING_STOP: "typing_stop",
    USER_TYPING: "user_typing",
    USER_PRESENCE: "user_presence",
    CALL_LOG_UPDATED: "call_log_updated",
  },
  CALLS: {
    JOIN_ROOM: "join_room",
    LEAVE_ROOM: "leave_room",
    ICE_OFFER: "ice-candidate-offer",
    ICE_ANSWER: "ice-candidate-answer",
    CALL_OFFER: "call-offer",
    CALL_ANSWER: "call-answer",
    STOP_CALL: "stop-call",
    REJECT_CALL: "reject-call",
    CALL_BUSY: "call-busy",
    CALL_MEDIA_STATE: "call-media-state",
    CALL_MISSED: "call-missed",
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Media, Audio & Responsive Breakpoints                                      */
/* -------------------------------------------------------------------------- */

export type FileKind = "image" | "audio" | "video" | "document";
export type FilePreviewMode = "image" | "iframe" | "text" | "audio" | "video" | "none";

export interface FileTypeMeta {
  kind: FileKind;
  previewMode: FilePreviewMode;
  label: string;
  sublabel: string;
  badgeClass: string;
  iconColorClass: string;
  mimePrefixes?: readonly string[];
  mimes: readonly string[];
  extensions: readonly string[];
  basenames?: readonly string[];
}

export const FILE_TYPE_REGISTRY: readonly FileTypeMeta[] = [
  {
    kind: "image",
    previewMode: "image",
    label: "IMG",
    sublabel: "Image",
    badgeClass: "bg-sky-500/20 text-sky-600 dark:text-sky-400 ring-sky-500/25",
    iconColorClass: "text-sky-500",
    mimePrefixes: ["image/"],
    mimes: ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"],
    extensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif", ".avif", ".bmp"],
  },
  {
    kind: "document",
    previewMode: "iframe",
    label: "PDF",
    sublabel: "PDF Document",
    badgeClass: "bg-rose-500/20 text-rose-600 dark:text-rose-400 ring-rose-500/25",
    iconColorClass: "text-rose-500",
    mimes: ["application/pdf"],
    extensions: [".pdf"],
  },
  {
    kind: "document",
    previewMode: "none",
    label: "DOC",
    sublabel: "Word Document",
    badgeClass: "bg-blue-500/20 text-blue-600 dark:text-blue-400 ring-blue-500/25",
    iconColorClass: "text-blue-500",
    mimes: [
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.oasis.opendocument.text",
      "application/rtf",
    ],
    extensions: [".doc", ".docx", ".odt", ".rtf"],
  },
  {
    kind: "document",
    previewMode: "none",
    label: "XLS",
    sublabel: "Spreadsheet",
    badgeClass: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 ring-emerald-500/25",
    iconColorClass: "text-emerald-500",
    mimes: [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ],
    extensions: [".xls", ".xlsx", ".csv"],
  },
  {
    kind: "document",
    previewMode: "none",
    label: "PPT",
    sublabel: "Presentation",
    badgeClass: "bg-amber-500/20 text-amber-600 dark:text-amber-400 ring-amber-500/25",
    iconColorClass: "text-amber-500",
    mimes: [
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    extensions: [".ppt", ".pptx"],
  },
  {
    kind: "document",
    previewMode: "text",
    label: "MD",
    sublabel: "Markdown / README",
    badgeClass: "bg-teal-500/20 text-teal-600 dark:text-teal-400 ring-teal-500/25",
    iconColorClass: "text-teal-500",
    mimes: ["text/markdown", "text/x-markdown"],
    extensions: [".md", ".markdown"],
    basenames: ["readme", "license", "changelog"],
  },
  {
    kind: "document",
    previewMode: "text",
    label: "TXT",
    sublabel: "Text Document",
    badgeClass: "bg-slate-500/20 text-slate-600 dark:text-slate-300 ring-slate-500/25",
    iconColorClass: "text-slate-500",
    mimes: ["text/plain"],
    extensions: [".txt", ".log"],
  },
  {
    kind: "audio",
    previewMode: "audio",
    label: "AUDIO",
    sublabel: "Audio File",
    badgeClass: "bg-violet-500/20 text-violet-600 dark:text-violet-400 ring-violet-500/25",
    iconColorClass: "text-violet-500",
    mimePrefixes: ["audio/"],
    mimes: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4", "audio/aac", "audio/webm", "audio/flac"],
    extensions: [".mp3", ".wav", ".ogg", ".opus", ".m4a", ".aac", ".flac", ".weba"],
  },
  {
    kind: "video",
    previewMode: "video",
    label: "VIDEO",
    sublabel: "Video File",
    badgeClass: "bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 ring-indigo-500/25",
    iconColorClass: "text-indigo-500",
    mimePrefixes: ["video/"],
    mimes: ["video/mp4", "video/webm", "video/quicktime"],
    extensions: [".mp4", ".webm", ".mov", ".m4v", ".mkv", ".avi"],
  },
] as const;

export const DEFAULT_FILE_TYPE_META: Omit<FileTypeMeta, "mimes" | "extensions"> = {
  kind: "document",
  previewMode: "none",
  label: "FILE",
  sublabel: "Attachment",
  badgeClass: "bg-primary/15 text-primary ring-primary/25",
  iconColorClass: "text-primary",
};

export const MEDIA_LIMITS = {
  MAX_DOCUMENT_BYTES: 12 * 1024 * 1024,
  MAX_DOCUMENT_LABEL: "12 MB",
  FILE_ACCEPT: [
    ...FILE_TYPE_REGISTRY.flatMap((entry) => [
      ...entry.extensions,
      ...(entry.mimePrefixes?.map((p) => `${p}*`) ?? entry.mimes),
    ]),
    "README",
    "readme",
  ].join(","),
  MAX_S3_BATCH_IMAGES: 5,
  IMAGE_MAX_DIMENSION_PX: 1440,
  GROUP_AVATAR_MAX_DIMENSION_PX: 512,
  IMAGE_COMPRESSION_QUALITY: 0.84,
  CAMERA_CAPTURE_QUALITY: 0.9,
  CAMERA_IDEAL_WIDTH: 1280,
  CAMERA_IDEAL_HEIGHT: 720,
} as const;

export const WAVESURFER_DEFAULTS = {
  OUTGOING_WAVE_COLOR: "rgba(255,255,255,0.42)",
  INCOMING_WAVE_COLOR: "rgba(134,150,160,0.45)",
  OUTGOING_PROGRESS_COLOR: "#34d399",
  INCOMING_PROGRESS_COLOR: "#10b981",
  BAR_WIDTH: 2.5,
  BAR_GAP: 2,
  BAR_RADIUS: 3,
  DEFAULT_HEIGHT: 30,
  PLAYBACK_RATES: [1, 1.5, 2] as const,
} as const;

export const LIGHTBOX_ZOOM = {
  MIN: 0.5,
  MAX: 3.5,
  STEP: 0.25,
  WHEEL_STEP: 0.2,
  DEFAULT: 1,
} as const;

export const BREAKPOINTS = {
  MOBILE_QUERY: "(max-width: 767px)",
  DESKTOP_QUERY: "(min-width: 1024px)",
} as const;

/* -------------------------------------------------------------------------- */
/* WebRTC & Sender Palette                                                    */
/* -------------------------------------------------------------------------- */

export const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ],
  iceCandidatePoolSize: 10,
};

export const SENDER_NAME_PALETTE = [
  "text-emerald-500 dark:text-emerald-400",
  "text-sky-600 dark:text-sky-400",
  "text-amber-600 dark:text-amber-400",
  "text-rose-600 dark:text-rose-400",
  "text-violet-600 dark:text-violet-400",
  "text-cyan-600 dark:text-cyan-400",
] as const;

export function getSenderColorClass(seed?: string | null): string {
  if (!seed) return SENDER_NAME_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return SENDER_NAME_PALETTE[hash % SENDER_NAME_PALETTE.length];
}

/* -------------------------------------------------------------------------- */
/* UI Defaults                                                                */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Chat Feature                                                               */
/* -------------------------------------------------------------------------- */

export const CHAT_UI_CONSTANTS = {
  SCROLL_UP_THRESHOLD_PX: 140,
  REPLY_HIGHLIGHT_DURATION_MS: 1_400,
  SEARCH_DEBOUNCE_MS: UI_DEFAULTS.SEARCH_DEBOUNCE_MS,
  SIDEBAR_SKELETON_ROWS: 8,
  UNREAD_BADGE_CAP: 99,
  LAST_MESSAGE_PREVIEW_MAX_LENGTH: 100,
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

/* -------------------------------------------------------------------------- */
/* Calls Feature                                                              */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Contacts Feature                                                           */
/* -------------------------------------------------------------------------- */

export const CONTACTS_CONFIG = {
  SEARCH_DEBOUNCE_MS: UI_DEFAULTS.SEARCH_DEBOUNCE_MS,
  SKELETON_ROWS: 8,
} as const;

export const CONTACTS_COPY = {
  SEARCH_PLACEHOLDER: "Search by name or phone number...",
  EMPTY_TITLE: "No contacts found",
  EMPTY_DESCRIPTION: "Other registered users will appear here automatically.",
  noMatchesFor: (query: string) => `No contacts matched "${query}".`,
} as const;

/* -------------------------------------------------------------------------- */
/* Groups Feature                                                             */
/* -------------------------------------------------------------------------- */

export const GROUP_FORM_LIMITS = {
  NAME_MAX_LENGTH: 60,
  ABOUT_MAX_LENGTH: 200,
  ABOUT_ROWS: 3,
} as const;

export const GROUPS_CONFIG = {
  MEMBER_SKELETON_ROWS: 7,
  MEMBER_CHIP_MAX_WIDTH_PX: 100,
} as const;

export const CREATE_GROUP_STEPS = {
  MEMBERS: "members",
  DETAILS: "details",
} as const;

export type CreateGroupStep =
  (typeof CREATE_GROUP_STEPS)[keyof typeof CREATE_GROUP_STEPS];

export const GROUP_COPY = {
  NO_DESCRIPTION: "No group description added yet.",
  MEMBER_FALLBACK_SUBTITLE: "Available",
  PARTICIPANT_FALLBACK_SUBTITLE: "Member",
} as const;

/* -------------------------------------------------------------------------- */
/* Profile Feature                                                            */
/* -------------------------------------------------------------------------- */

export const PROFILE_FIELD_LIMITS = {
  NAME_MAX_LENGTH: 40,
  ABOUT_MAX_LENGTH: 120,
} as const;

export const PROFILE_COPY = {
  NAME_PLACEHOLDER: "Enter your display name",
  NAME_EMPTY: "Add your name",
  NAME_HELPER: "This name will be visible to your WhatsApp contacts.",
  LOGOUT_ALL_TITLE: "Sign out from all devices?",
  LOGOUT_ALL_DESCRIPTION:
    "This revokes all active 30-day refresh sessions across every browser and device signed in to your account.",
} as const;

/* -------------------------------------------------------------------------- */
/* Status Feature                                                             */
/* -------------------------------------------------------------------------- */

export const STATUS_PLAYER_CONFIG = {
  SLIDE_DURATION_SEC: 8,
  TICK_INTERVAL_MS: 100,
  TICK_STEP_SEC: 0.1,
} as const;

export const STATUS_CAPTIONS = {
  UPLOADED_PHOTO: "Shared a photo",
  CAMERA_PHOTO: "Captured via camera",
} as const;

export const STATUS_TOASTS = {
  UPLOADED: "Added to your status!",
  CAMERA_POSTED: "Photo posted to your status!",
} as const;

export const INITIAL_STATUS_STORIES: StatusStory[] = [
  {
    id: "my-status",
    userName: "My Status",
    timestamp: "Tap to add or view status updates",
    isMyStatus: true,
    isViewed: false,
    slides: [
      {
        id: "my-1",
        imageUrl:
          "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        caption: "Building with React 19 & shadcn/ui",
        createdAt: "Just now",
      },
    ],
  },
  {
    id: "story-arjun",
    userName: "Arjun Mehta",
    timestamp: "12 minutes ago",
    isViewed: false,
    slides: [
      {
        id: "arjun-1",
        imageUrl:
          "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80",
        caption: "Morning trek above the clouds",
        createdAt: "12 minutes ago",
      },
      {
        id: "arjun-2",
        imageUrl:
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
        caption: "Golden hour reflections",
        createdAt: "8 minutes ago",
      },
    ],
  },
  {
    id: "story-priya",
    userName: "Priya Sharma",
    timestamp: "42 minutes ago",
    isViewed: true,
    slides: [
      {
        id: "priya-1",
        imageUrl:
          "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
        caption: "Weekend coffee & design sprint",
        createdAt: "42 minutes ago",
      },
    ],
  },
];

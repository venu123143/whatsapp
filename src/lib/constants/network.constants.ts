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
    GET_ALL_MESSAGES: "get_all_messages",
    SEND_MESSAGE: "send_message",
    RECEIVE_MESSAGE: "recieve_message",
    EDIT_MESSAGE: "edit_message",
    UPDATE_MESSAGE: "update_msg",
    DELETE_MESSAGE: "delete_message",
    DELETED_BROADCAST: "delete_msg",
    CREATE_CONNECTION: "create_connection",
    NEW_CONNECTION: "new_connection",
    ONLINE_STATUS: "online_status",
    UPDATE_SEEN: "update_seen",
    UPDATE_VIEW: "update_view",
  },
  CALLS: {
    JOIN_ROOM: "join_room",
    ICE_OFFER: "ice-candidate-offer",
    ICE_ANSWER: "ice-candidate-answer",
    CALL_OFFER: "call-offer",
    CALL_ANSWER: "call-answer",
    STOP_CALL: "stop-call",
  },
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    SEND_OTP: "/users/sendotp",
    VERIFY_OTP: "/users/verifyotp",
    REFRESH: "/users/refresh",
    ME: "/users/me",
    LOGOUT: "/users/logout",
    LOGOUT_ALL: "/users/logout-all",
  },
  USERS: {
    LIST: "/users/",
    UPDATE: (id: string) => `/users/updateuser/${id}`,
    UPDATE_AVATAR: (id: string) => `/users/updateprofile/${id}`,
    UPLOAD_IMAGES: "/users/images",
    DELETE_IMAGE: (key: string) => `/users/img/${encodeURIComponent(key)}`,
  },
  CHAT: {
    CHATS: "/msg/chats",
    ROOM_MESSAGES: (roomId: string) => `/msg/chats/${encodeURIComponent(roomId)}/messages`,
  },
  GROUPS: {
    CREATE: "/groups/create",
    LIST: "/groups/getall",
    BY_ID: (groupId: string) => `/groups/${groupId}`,
    BACKUP: (groupId: string) => `/groups/${groupId}/backup`,
    ADD_USER: (groupId: string) => `/groups/addUserToGroup/${groupId}`,
    ADD_ADMIN: (groupId: string) => `/groups/addAdminToGroup/${groupId}`,
    REMOVE_ADMIN: (groupId: string) => `/groups/deleteUserFromAdmins/${groupId}`,
    LEAVE: (groupId: string) => `/groups/leaveUserFromGroup/${groupId}`,
  },
  CALLS: {
    CREATE: "/calls/create-call",
    HISTORY: "/calls/get-calls-history",
    LIVE: "/calls/get-live-calls?status=live",
    UPDATE: (id: string) => `/calls/update-call/${id}`,
  },
} as const;

export const NO_REFRESH_ENDPOINTS: readonly string[] = [
  API_ENDPOINTS.AUTH.SEND_OTP,
  API_ENDPOINTS.AUTH.VERIFY_OTP,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
];

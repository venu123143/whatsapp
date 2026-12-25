export const queryKeys = {
  auth: {
    me: () => ["auth", "me"] as const,
  },
  chat: {
    all: ["chat"] as const,
    chats: () => ["chat", "list"] as const,
    messages: (roomId: string) => ["chat", "messages", roomId] as const,
  },
  calls: {
    all: ["calls"] as const,
    live: () => ["calls", "live"] as const,
    history: () => ["calls", "history"] as const,
  },
  users: {
    all: ["users"] as const,
  },
  groups: {
    all: ["groups"] as const,
    detail: (groupId: string) => ["groups", groupId] as const,
  },
} as const;

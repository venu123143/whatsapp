import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { groupsApi } from "@/lib/api/services/groupsApi";
import { usersApi } from "@/lib/api/services/usersApi";
import { createApiThunk } from "@/store/createAppThunk";
import type {
  ChatConnection,
  ChatMessage,
  GroupDetails,
  MessageDeliveredEventPayload,
  TypingUser,
  UpdateViewEventPayload,
  User,
  UserPresenceEventPayload,
  UserTypingEventPayload,
} from "@/types/models";

export type ChatFilterTab = "all" | "unread" | "groups";

export interface ChatState {
  connections: ChatConnection[];
  activeRoomId: string | null;
  directoryUsers: User[];
  groups: GroupDetails[];
  chatSearch: string;
  inChatSearch: string;
  filterTab: ChatFilterTab;
  replyingTo: ChatMessage | null;
  editingMessage: ChatMessage | null;
  deletingMessage: ChatMessage | null;
  chatsLoading: boolean;
  typingByRoom: Record<string, TypingUser[]>;
}

const initialState: ChatState = {
  connections: [],
  activeRoomId: null,
  directoryUsers: [],
  groups: [],
  chatSearch: "",
  inChatSearch: "",
  filterTab: "all",
  replyingTo: null,
  editingMessage: null,
  deletingMessage: null,
  chatsLoading: false,
  typingByRoom: {},
};

function getConnectionTimestamp(conn: ChatConnection): number {
  const raw = conn.lastMessage?.date ?? conn.sortField ?? conn.createdAt;
  if (!raw) return 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function sortConnectionsByRecency(connections: ChatConnection[]) {
  connections.sort(
    (a, b) => getConnectionTimestamp(b) - getConnectionTimestamp(a)
  );
}

export const fetchDirectoryUsersThunk = createApiThunk<User[]>(
  "chat/fetchDirectoryUsers",
  (_arg, { signal }) => usersApi.getAllUsers(signal),
  { showError: true }
);

export const fetchGroupsThunk = createApiThunk<GroupDetails[]>(
  "chat/fetchGroups",
  (_arg, { signal }) => groupsApi.getAllGroups(signal),
  { showError: false }
);

export const createGroupApiThunk = createApiThunk<GroupDetails, FormData>(
  "chat/createGroupApi",
  (formData, { signal }) => groupsApi.createGroup(formData, signal),
  { success: "Group created", showError: true }
);

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setChatsLoading(state, action: PayloadAction<boolean>) {
      state.chatsLoading = action.payload;
    },
    setAllConnections(state, action: PayloadAction<ChatConnection[]>) {
      state.connections = Array.isArray(action.payload)
        ? action.payload.map((c) => ({ ...c, messages: [] }))
        : [];
      sortConnectionsByRecency(state.connections);
      state.chatsLoading = false;
    },
    mergeConnectionsPage(state, action: PayloadAction<ChatConnection[]>) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      const existingMap = new Map(
        state.connections.map((conn) => [conn.room_id, conn])
      );

      for (const item of incoming) {
        const prev = existingMap.get(item.room_id);
        if (!prev) {
          existingMap.set(item.room_id, { ...item, messages: [] });
          continue;
        }
        const prevTs = getConnectionTimestamp(prev);
        const nextTs = getConnectionTimestamp(item);
        const keepPrevLastMsg = prevTs > nextTs && Boolean(prev.lastMessage);

        existingMap.set(item.room_id, {
          ...prev,
          ...item,
          messages: [],
          lastMessage: keepPrevLastMsg ? prev.lastMessage : item.lastMessage,
          unreadCount:
            state.activeRoomId === item.room_id
              ? 0
              : keepPrevLastMsg
              ? prev.unreadCount
              : item.unreadCount,
          online_status: item.online_status ?? prev.online_status,
          lastSeen: item.lastSeen ?? prev.lastSeen,
        });
      }

      state.connections = Array.from(existingMap.values());
      sortConnectionsByRecency(state.connections);
      state.chatsLoading = false;
    },
    setActiveRoomId(state, action: PayloadAction<string | null>) {
      state.activeRoomId = action.payload;
      state.inChatSearch = "";
      state.replyingTo = null;
      if (action.payload) {
        const room = state.connections.find((c) => c.room_id === action.payload);
        if (room) {
          room.unreadCount = 0;
        }
      }
    },
    setChatSearch(state, action: PayloadAction<string>) {
      state.chatSearch = action.payload;
    },
    setInChatSearch(state, action: PayloadAction<string>) {
      state.inChatSearch = action.payload;
    },
    setFilterTab(state, action: PayloadAction<ChatFilterTab>) {
      state.filterTab = action.payload;
    },
    setReplyingTo(state, action: PayloadAction<ChatMessage | null>) {
      state.replyingTo = action.payload;
    },
    setEditingMessage(state, action: PayloadAction<ChatMessage | null>) {
      state.editingMessage = action.payload;
    },
    setDeletingMessage(state, action: PayloadAction<ChatMessage | null>) {
      state.deletingMessage = action.payload;
    },
    upsertSentMessage(state, action: PayloadAction<ChatMessage>) {
      const incoming = action.payload;
      const room = state.connections.find((c) => c.room_id === incoming.room_id);
      if (!room) return;
      room.lastMessage = {
        ...room.lastMessage,
        ...incoming,
      };
      sortConnectionsByRecency(state.connections);
    },
    receiveIncomingMessage(state, action: PayloadAction<ChatMessage>) {
      const msg = action.payload;
      const room = state.connections.find((c) => c.room_id === msg.room_id);
      if (!room) return;
      room.lastMessage = msg;
      if (state.activeRoomId !== room.room_id) {
        room.unreadCount = (room.unreadCount ?? 0) + 1;
      } else {
        room.unreadCount = 0;
      }
      sortConnectionsByRecency(state.connections);
    },
    updateExistingMessage(state, action: PayloadAction<ChatMessage>) {
      const updated = action.payload;
      const room = state.connections.find((c) => c.room_id === updated.room_id);
      if (!room) return;
      if (room.lastMessage?._id === updated._id) {
        room.lastMessage = {
          ...room.lastMessage,
          ...updated,
        };
      }
    },
    removeMessageLocally(
      state,
      action: PayloadAction<{ room_id: string; messageId: string }>
    ) {
      const { room_id, messageId } = action.payload;
      const room = state.connections.find((c) => c.room_id === room_id);
      if (!room) return;
      if (room.lastMessage?._id === messageId) {
        room.lastMessage = null;
      }
    },
    applyUpdateView(state, action: PayloadAction<UpdateViewEventPayload>) {
      const { room_id, messageIds, seenAt } = action.payload;
      const room = state.connections.find((c) => c.room_id === room_id);
      if (!room || !room.lastMessage?.isMyMsg) return;

      const targetIds = new Set(messageIds ?? []);
      if (
        targetIds.size === 0 ||
        (room.lastMessage._id && targetIds.has(room.lastMessage._id))
      ) {
        room.lastMessage.seen = true;
        room.lastMessage.status = "read";
        room.lastMessage.seenAt = seenAt;
      }
    },
    applyMessagesDelivered(
      state,
      action: PayloadAction<MessageDeliveredEventPayload>
    ) {
      const { room_id, messageIds, deliveredAt } = action.payload;
      const room = state.connections.find((c) => c.room_id === room_id);
      if (!room?.lastMessage?._id || !messageIds?.length) return;
      if (messageIds.includes(room.lastMessage._id)) {
        room.lastMessage.deliveredAt = deliveredAt;
        if (!room.lastMessage.seen) {
          room.lastMessage.status = "delivered";
        }
      }
    },
    setRoomOnlineStatus(
      state,
      action: PayloadAction<{
        room_id: string;
        online_status: boolean;
        lastSeen?: string | null;
      }>
    ) {
      const room = state.connections.find(
        (c) => c.room_id === action.payload.room_id
      );
      if (room) {
        room.online_status = Boolean(action.payload.online_status);
        if (action.payload.lastSeen !== undefined) {
          room.lastSeen = action.payload.lastSeen;
        }
      }
    },
    applyUserPresence(state, action: PayloadAction<UserPresenceEventPayload>) {
      const { userId, online_status, lastSeen } = action.payload;
      state.connections.forEach((room) => {
        if (
          room.conn_type === "onetoone" &&
          room.users?.some((u) => u._id === userId)
        ) {
          room.online_status = online_status;
          room.lastSeen = lastSeen;
        }
      });
    },
    setUserTyping(state, action: PayloadAction<UserTypingEventPayload>) {
      const { room_id, userId, userName, isTyping } = action.payload;
      const current = state.typingByRoom[room_id] ?? [];
      if (isTyping) {
        if (!current.some((u) => u.userId === userId)) {
          state.typingByRoom[room_id] = [...current, { userId, userName }];
        }
      } else {
        state.typingByRoom[room_id] = current.filter((u) => u.userId !== userId);
      }
    },
    markRoomMessagesSeen(state, action: PayloadAction<string>) {
      const room = state.connections.find((c) => c.room_id === action.payload);
      if (!room) return;
      room.unreadCount = 0;
    },
    clearRoomMessagesLocal(state, action: PayloadAction<string>) {
      const room = state.connections.find((c) => c.room_id === action.payload);
      if (room) {
        room.messages = [];
        room.lastMessage = null;
      }
    },
    resetChatState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDirectoryUsersThunk.fulfilled, (state, action) => {
        state.directoryUsers = Array.isArray(action.payload)
          ? action.payload
          : [];
      })
      .addCase(fetchGroupsThunk.fulfilled, (state, action) => {
        state.groups = Array.isArray(action.payload) ? action.payload : [];
      });
  },
});

export const {
  setChatsLoading,
  setAllConnections,
  mergeConnectionsPage,
  setActiveRoomId,
  setChatSearch,
  setInChatSearch,
  setFilterTab,
  setReplyingTo,
  setEditingMessage,
  setDeletingMessage,
  upsertSentMessage,
  receiveIncomingMessage,
  updateExistingMessage,
  removeMessageLocally,
  applyUpdateView,
  applyMessagesDelivered,
  setRoomOnlineStatus,
  applyUserPresence,
  setUserTyping,
  markRoomMessagesSeen,
  clearRoomMessagesLocal,
  resetChatState,
} = chatSlice.actions;

export default chatSlice.reducer;

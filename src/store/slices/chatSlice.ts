import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { groupsApi } from "@/lib/api/services/groupsApi";
import { usersApi } from "@/lib/api/services/usersApi";
import { createApiThunk } from "@/store/createAppThunk";
import type {
  ChatConnection,
  ChatMessage,
  GroupDetails,
  User,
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
};

function sortConnectionsByRecency(connections: ChatConnection[]) {
  connections.sort((a, b) => {
    const timeA = a.lastMessage?.date
      ? new Date(a.lastMessage.date).getTime()
      : a.createdAt
      ? new Date(a.createdAt).getTime()
      : 0;
    const timeB = b.lastMessage?.date
      ? new Date(b.lastMessage.date).getTime()
      : b.createdAt
      ? new Date(b.createdAt).getTime()
      : 0;
    return timeB - timeA;
  });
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
      state.connections = Array.isArray(action.payload) ? action.payload : [];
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

      const existingIdx = room.messages.findIndex(
        (m) =>
          (incoming._id && m._id === incoming._id) ||
          (incoming.clientTempId && m.clientTempId === incoming.clientTempId) ||
          new Date(m.date).getTime() === new Date(incoming.date).getTime()
      );

      if (existingIdx !== -1) {
        room.messages[existingIdx] = {
          ...room.messages[existingIdx],
          ...incoming,
        };
      } else {
        room.messages.push(incoming);
      }
      room.lastMessage = incoming;
      sortConnectionsByRecency(state.connections);
    },
    receiveIncomingMessage(state, action: PayloadAction<ChatMessage>) {
      const msg = action.payload;
      const room = state.connections.find((c) => c.room_id === msg.room_id);
      if (!room) return;

      const alreadyExists = room.messages.some(
        (m) => (msg._id && m._id === msg._id) || m.date === msg.date
      );
      if (!alreadyExists) {
        room.messages.push(msg);
      }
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

      const idx = room.messages.findIndex((m) => m._id === updated._id);
      if (idx !== -1) {
        room.messages[idx] = {
          ...room.messages[idx],
          ...updated,
        };
        if (room.lastMessage?._id === updated._id) {
          room.lastMessage = room.messages[idx];
        }
      }
    },
    setRoomOnlineStatus(
      state,
      action: PayloadAction<{ room_id: string; online_status: boolean }>
    ) {
      const room = state.connections.find(
        (c) => c.room_id === action.payload.room_id
      );
      if (room) {
        room.online_status = Boolean(action.payload.online_status);
      }
    },
    markRoomMessagesSeen(state, action: PayloadAction<string>) {
      const room = state.connections.find((c) => c.room_id === action.payload);
      if (!room) return;
      room.unreadCount = 0;
      room.messages.forEach((m) => {
        if (!m.isMyMsg) {
          m.seen = true;
        }
      });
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
  setRoomOnlineStatus,
  markRoomMessagesSeen,
  clearRoomMessagesLocal,
  resetChatState,
} = chatSlice.actions;

export default chatSlice.reducer;

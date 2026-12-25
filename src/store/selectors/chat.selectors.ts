import { createSelector } from "@reduxjs/toolkit";
import { formatMessageTime } from "@/lib/utils/date";
import type { RootState } from "@/store";

export const selectChatState = (state: RootState) => state.chat;
export const selectConnections = (state: RootState) => state.chat.connections;
export const selectActiveRoomId = (state: RootState) => state.chat.activeRoomId;
export const selectDirectoryUsers = (state: RootState) => state.chat.directoryUsers;
export const selectChatSearch = (state: RootState) => state.chat.chatSearch;
export const selectInChatSearch = (state: RootState) => state.chat.inChatSearch;
export const selectFilterTab = (state: RootState) => state.chat.filterTab;
export const selectChatsLoading = (state: RootState) => state.chat.chatsLoading;
export const selectReplyingTo = (state: RootState) => state.chat.replyingTo;
export const selectEditingMessage = (state: RootState) => state.chat.editingMessage;
export const selectDeletingMessage = (state: RootState) => state.chat.deletingMessage;
export const selectTypingByRoom = (state: RootState) => state.chat.typingByRoom;

export const selectActiveRoomTypingUsers = createSelector(
  [selectTypingByRoom, selectActiveRoomId],
  (typingByRoom, activeRoomId) =>
    activeRoomId ? typingByRoom[activeRoomId] ?? [] : []
);

export const selectActiveConnection = createSelector(
  [selectConnections, selectActiveRoomId],
  (connections, activeRoomId) =>
    activeRoomId
      ? connections.find((c) => c.room_id === activeRoomId) ?? null
      : null
);

export const selectUnreadChatsCount = createSelector(
  [selectConnections],
  (connections) => connections.reduce((count, c) => count + (c.unreadCount > 0 ? 1 : 0), 0)
);

export const selectActiveVisibleMessages = createSelector(
  [selectActiveConnection, selectInChatSearch],
  (activeConnection, inChatSearch) => {
    const messages = activeConnection?.messages ?? [];
    const query = inChatSearch.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((m) => m.message?.toLowerCase().includes(query));
  }
);

export const selectActiveRoomImageItems = createSelector(
  [selectActiveConnection],
  (activeConnection) =>
    (activeConnection?.messages ?? [])
      .filter((m) => m.msgType === "image" && Boolean(m.file))
      .map((m) => ({
        url: m.file as string,
        caption: formatMessageTime(m.date),
        timestamp: m.date,
      }))
);

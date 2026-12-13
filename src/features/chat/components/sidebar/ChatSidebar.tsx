import { useMemo } from "react";
import { MessagesSquareIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { ListSkeleton } from "@/components/shared/ListSkeleton";
import { SearchInput } from "@/components/shared/SearchInput";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatFilterTabs } from "@/features/chat/components/sidebar/ChatFilterTabs";
import { ChatListItem } from "@/features/chat/components/sidebar/ChatListItem";
import { ChatSidebarHeader } from "@/features/chat/components/sidebar/ChatSidebarHeader";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import { filterChatConnections } from "@/features/chat/utils/chatFilters";
import { useDebounce } from "@/hooks/useDebounce";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomId,
  selectChatSearch,
  selectChatsLoading,
  selectConnections,
  selectFilterTab,
  selectIncomingCall,
  selectUnreadChatsCount,
} from "@/store/selectors";
import {
  setActiveRoomId,
  setChatSearch,
  setFilterTab,
} from "@/store/slices/chatSlice";
import { setActiveSheet } from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

export function ChatSidebar() {
  const dispatch = useAppDispatch();
  const { checkRoomOnlineStatus, emitSeenForRoom } = useSockets();

  const connections = useAppSelector(selectConnections);
  const activeRoomId = useAppSelector(selectActiveRoomId);
  const chatSearch = useAppSelector(selectChatSearch);
  const filterTab = useAppSelector(selectFilterTab);
  const chatsLoading = useAppSelector(selectChatsLoading);
  const unreadRoomsCount = useAppSelector(selectUnreadChatsCount);
  const incomingCall = useAppSelector(selectIncomingCall);

  const debouncedQuery = useDebounce(
    chatSearch,
    CHAT_UI_CONSTANTS.SEARCH_DEBOUNCE_MS
  );

  const filteredConnections = useMemo(
    () => filterChatConnections(connections, filterTab, debouncedQuery),
    [connections, debouncedQuery, filterTab]
  );

  const handleSelectRoom = (room: ChatConnection) => {
    dispatch(setActiveRoomId(room.room_id));
    checkRoomOnlineStatus(room);
    if (room.unreadCount > 0) {
      emitSeenForRoom(room);
    }
  };

  const hasActiveFilters = Boolean(chatSearch || filterTab !== "all");

  return (
    <div className="flex h-full w-full flex-col bg-sidebar select-none pb-16 md:pb-0">
      <ChatSidebarHeader totalChats={connections.length} />

      <div className="space-y-2.5 px-3.5 py-2.5 border-b bg-sidebar">
        <SearchInput
          value={chatSearch}
          onChange={(val) => dispatch(setChatSearch(val))}
          placeholder="Search chats or messages..."
        />

        <ChatFilterTabs
          activeTab={filterTab}
          unreadCount={unreadRoomsCount}
          onTabChange={(tab) => dispatch(setFilterTab(tab))}
        />
      </div>

      <ScrollArea className="flex-1">
        {chatsLoading ? (
          <ListSkeleton rows={CHAT_UI_CONSTANTS.SIDEBAR_SKELETON_ROWS} />
        ) : filteredConnections.length === 0 ? (
          <EmptyState
            icon={<MessagesSquareIcon className="size-6" />}
            title={
              hasActiveFilters
                ? "No matching conversations"
                : "No conversations yet"
            }
            description={
              hasActiveFilters
                ? "Try clearing your search filter or switching tabs."
                : "Start a private chat or create a group with your contacts."
            }
            actionLabel={hasActiveFilters ? "Reset Filters" : "Start New Chat"}
            onAction={() => {
              if (hasActiveFilters) {
                dispatch(setChatSearch(""));
                dispatch(setFilterTab("all"));
              } else {
                dispatch(setActiveSheet("new-chat"));
              }
            }}
            className="mt-10"
          />
        ) : (
          <div className="flex flex-col">
            {filteredConnections.map((conn) => (
              <ChatListItem
                key={conn.room_id}
                connection={conn}
                isActive={conn.room_id === activeRoomId}
                isIncomingCall={
                  incomingCall.active && incomingCall.roomId === conn.room_id
                }
                onSelect={handleSelectRoom}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

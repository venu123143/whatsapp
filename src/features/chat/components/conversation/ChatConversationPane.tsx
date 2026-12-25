import { useCallback, useEffect, useMemo } from "react";
import { Loader2Icon, MessageSquareDashedIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { MessageComposer } from "@/features/chat/components/composer";
import { DateDividerPill } from "@/features/chat/components/conversation/DateDividerPill";
import { ScrollToBottomButton } from "@/features/chat/components/conversation/ScrollToBottomButton";
import { ChatHeader } from "@/features/chat/components/header";
import { MessageBubble } from "@/features/chat/components/message";
import { useChatScroll } from "@/features/chat/hooks/useChatScroll";
import { useRoomMessagesQuery } from "@/features/chat/hooks/useRoomMessagesQuery";
import {
  getMessageDomId,
  getMessageStableKey,
} from "@/features/chat/utils/messageParser";
import { formatMessageTime, isDifferentDay } from "@/lib/utils/date";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomTypingUsers,
  selectInChatSearch,
} from "@/store/selectors";
import { openLightbox } from "@/store/slices/uiSlice";
import type { ChatConnection, ChatMessage } from "@/types/models";

export function ChatConversationPane({
  connection,
}: {
  connection: ChatConnection;
}) {
  const dispatch = useAppDispatch();
  const { emitSeenForRoom } = useSockets();

  const inChatSearch = useAppSelector(selectInChatSearch);
  const typingUsers = useAppSelector(selectActiveRoomTypingUsers);

  const {
    messages,
    imageItems,
    isLoadingInitial,
    isFetchingOlder,
    hasMoreOlder,
    fetchOlder,
  } = useRoomMessagesQuery(connection.room_id);

  const visibleMessages = useMemo(() => {
    const query = inChatSearch.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((m) => m.message?.toLowerCase().includes(query));
  }, [inChatSearch, messages]);

  const roomImageItems = useMemo(
    () =>
      imageItems.map((item) => ({
        ...item,
        caption: formatMessageTime(item.timestamp),
      })),
    [imageItems]
  );

  const {
    scrollContainerRef,
    showScrollBottom,
    newBelowCount,
    scrollToBottom,
    handleScroll,
    jumpToReplyMessage,
  } = useChatScroll({
    roomId: connection.room_id,
    messages,
    isSearchActive: Boolean(inChatSearch.trim()),
    hasMoreOlder,
    isFetchingOlder,
    onLoadOlder: fetchOlder,
  });

  useEffect(() => {
    const unreadIds = messages
      .filter((m) => !m.isMyMsg && !m.seen && Boolean(m._id))
      .map((m) => m._id as string);
    if (unreadIds.length > 0) {
      emitSeenForRoom(connection.room_id, unreadIds);
    }
  }, [connection.room_id, emitSeenForRoom, messages]);

  const handleOpenImage = useCallback(
    (clickedMessage: ChatMessage) => {
      if (!clickedMessage.file) return;
      const index = roomImageItems.findIndex(
        (item) => item.url === clickedMessage.file
      );
      dispatch(
        openLightbox({
          items:
            roomImageItems.length > 0
              ? roomImageItems
              : [{ url: clickedMessage.file }],
          initialIndex: index >= 0 ? index : 0,
        })
      );
    },
    [dispatch, roomImageItems]
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
      <ChatHeader connection={connection} />

      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full w-full overflow-y-auto chat-wallpaper px-3 sm:px-8 lg:px-14 py-4 space-y-1.5"
        >
          {isFetchingOlder && (
            <div className="flex justify-center py-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border bg-card/90 px-3 py-1 text-xs text-muted-foreground shadow-2xs">
                <Loader2Icon className="size-3.5 animate-spin text-primary" />
                Loading older messages...
              </div>
            </div>
          )}

          {isLoadingInitial ? (
            <div className="flex h-full items-center justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-sm text-muted-foreground shadow-sm">
                <Loader2Icon className="size-4 animate-spin text-primary" />
                Loading conversation...
              </div>
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={<MessageSquareDashedIcon className="size-6" />}
                title={
                  inChatSearch
                    ? "No matching messages"
                    : "Start the conversation"
                }
                description={
                  inChatSearch
                    ? `No messages contain "${inChatSearch}".`
                    : "Send a message, photo, document, audio, or video below."
                }
                className="rounded-2xl border bg-card/85 backdrop-blur-xs py-8"
              />
            </div>
          ) : (
            visibleMessages.map((msg, idx) => {
              const prevMsg = idx > 0 ? visibleMessages[idx - 1] : undefined;
              const showDatePill = isDifferentDay(msg.date, prevMsg?.date);

              return (
                <div
                  key={getMessageStableKey(msg, idx)}
                  className="space-y-2"
                >
                  {showDatePill && <DateDividerPill isoDate={msg.date} />}

                  <MessageBubble
                    message={msg}
                    domId={getMessageDomId(msg)}
                    recipientOnline={Boolean(connection.online_status)}
                    highlightQuery={inChatSearch}
                    onJumpToReply={jumpToReplyMessage}
                    onOpenImage={handleOpenImage}
                  />
                </div>
              );
            })
          )}

          {typingUsers.length > 0 && (
            <div className="flex justify-start px-2.5 pt-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-bubble-incoming px-3 py-1.5 text-xs text-muted-foreground shadow-sm">
                <span className="inline-flex gap-0.5">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-bounce" />
                </span>
                <span>
                  {connection.conn_type === "group"
                    ? `${typingUsers[0]?.userName || "Someone"} is typing`
                    : "typing"}
                </span>
              </div>
            </div>
          )}
        </div>

        <ScrollToBottomButton
          visible={showScrollBottom}
          unreadBelowCount={newBelowCount}
          onClick={() => scrollToBottom("smooth")}
        />
      </div>

      <MessageComposer connection={connection} />
    </div>
  );
}

import { useCallback, useEffect } from "react";
import { MessageSquareDashedIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { MessageComposer } from "@/features/chat/components/composer";
import { DateDividerPill } from "@/features/chat/components/conversation/DateDividerPill";
import { ScrollToBottomButton } from "@/features/chat/components/conversation/ScrollToBottomButton";
import { ChatHeader } from "@/features/chat/components/header";
import { MessageBubble } from "@/features/chat/components/message";
import { useChatScroll } from "@/features/chat/hooks/useChatScroll";
import {
  getMessageDomId,
  getMessageStableKey,
} from "@/features/chat/utils/messageParser";
import { isDifferentDay } from "@/lib/utils/date";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomImageItems,
  selectActiveVisibleMessages,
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
  const visibleMessages = useAppSelector(selectActiveVisibleMessages);
  const roomImageItems = useAppSelector(selectActiveRoomImageItems);

  const {
    scrollContainerRef,
    showScrollBottom,
    newBelowCount,
    scrollToBottom,
    handleScroll,
    jumpToReplyMessage,
  } = useChatScroll({
    connection,
    isSearchActive: Boolean(inChatSearch.trim()),
  });

  useEffect(() => {
    const hasUnread = connection.messages?.some((m) => !m.isMyMsg && !m.seen);
    if (hasUnread) {
      emitSeenForRoom(connection);
    }
  }, [connection, emitSeenForRoom]);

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
          {visibleMessages.length === 0 ? (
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
                    : "Send a message, photo, or voice note below."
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

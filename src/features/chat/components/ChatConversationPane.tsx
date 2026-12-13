import { useCallback, useEffect, useMemo, useRef } from "react";
import { MessageSquareDashedIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { ChatHeader } from "@/features/chat/components/ChatHeader";
import { MessageBubble } from "@/features/chat/components/MessageBubble";
import { MessageComposer } from "@/features/chat/components/MessageComposer";
import { formatChatDayDivider, isDifferentDay } from "@/lib/utils/date";
import { formatMessageTime } from "@/lib/utils/date";
import { useAppDispatch, useAppSelector } from "@/store";
import { openLightbox } from "@/store/slices/uiSlice";
import type { ChatConnection, ChatMessage } from "@/types/models";

export function ChatConversationPane({
  connection,
}: {
  connection: ChatConnection;
}) {
  const dispatch = useAppDispatch();
  const { emitSeenForRoom } = useSockets();
  const inChatSearch = useAppSelector((s) => s.chat.inChatSearch);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages = useMemo(() => {
    const q = inChatSearch.trim().toLowerCase();
    if (!q) return connection.messages ?? [];
    return (connection.messages ?? []).filter((m) =>
      m.message?.toLowerCase().includes(q)
    );
  }, [connection.messages, inChatSearch]);

  const roomImageItems = useMemo(
    () =>
      (connection.messages ?? [])
        .filter((m) => m.msgType === "image" && Boolean(m.file))
        .map((m) => ({
          url: m.file as string,
          caption: formatMessageTime(m.date),
          timestamp: m.date,
        })),
    [connection.messages]
  );

  // Auto-scroll to newest message on room switch or new message arrival
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && !inChatSearch) {
      el.scrollTop = el.scrollHeight;
    }
  }, [connection.room_id, connection.messages?.length, inChatSearch]);

  // Mark incoming messages seen when viewing active room
  useEffect(() => {
    const hasUnread = connection.messages?.some((m) => !m.isMyMsg && !m.seen);
    if (hasUnread) {
      emitSeenForRoom(connection);
    }
  }, [connection, emitSeenForRoom]);

  const handleJumpToReply = useCallback((replyId: string) => {
    const el = document.getElementById(`msg-${replyId}`);
    if (!el || !scrollContainerRef.current) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("bg-primary/20");
    window.setTimeout(() => {
      el.classList.remove("bg-primary/20");
    }, 1400);
  }, []);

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

      {/* Message Stream */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto chat-wallpaper px-3 sm:px-8 lg:px-14 py-4 space-y-1.5"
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
            const msgKey = msg._id || msg.clientTempId || `${msg.date}-${idx}`;
            const domId = `msg-${msg._id || msg.date}`;

            return (
              <div key={msgKey} className="space-y-2">
                {showDatePill && (
                  <div className="sticky top-1 z-[5] flex justify-center my-2">
                    <span className="rounded-lg border bg-card/90 backdrop-blur-xs px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-2xs">
                      {formatChatDayDivider(msg.date)}
                    </span>
                  </div>
                )}

                <MessageBubble
                  message={msg}
                  domId={domId}
                  recipientOnline={Boolean(connection.online_status)}
                  highlightQuery={inChatSearch}
                  onJumpToReply={handleJumpToReply}
                  onOpenImage={handleOpenImage}
                />
              </div>
            );
          })
        )}
      </div>

      <MessageComposer connection={connection} />
    </div>
  );
}

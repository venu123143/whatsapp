import { useMemo } from "react";
import { BanIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { AudioMessagePlayer } from "@/features/chat/components/message/AudioMessagePlayer";
import { BubbleTail } from "@/features/chat/components/message/BubbleTail";
import { DeliveryTick } from "@/features/chat/components/message/DeliveryTick";
import { FileMessageCard } from "@/features/chat/components/message/FileMessageCard";
import { FormattedMessageText } from "@/features/chat/components/message/FormattedMessageText";
import { ImageMessageContent } from "@/features/chat/components/message/ImageMessageContent";
import {
  MessageHoverDropdown,
  MessageRightClickMenuContent,
} from "@/features/chat/components/message/MessageActionsMenu";
import { QuotedReplyPreview } from "@/features/chat/components/message/QuotedReplyPreview";
import { isDeletedChatMessage } from "@/features/chat/utils/messageParser";
import { getSenderColorClass } from "@/constants/constant";
import { cn } from "@/lib/utils/cn";
import { formatMessageTime } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/selectors";
import type { ChatMessage } from "@/types/models";

interface MessageBubbleProps {
  message: ChatMessage;
  domId: string;
  recipientOnline?: boolean;
  highlightQuery?: string;
  onJumpToReply: (replyId: string) => void;
  onOpenImage: (message: ChatMessage) => void;
}

export function MessageBubble({
  message,
  domId,
  recipientOnline = false,
  highlightQuery,
  onJumpToReply,
  onOpenImage,
}: MessageBubbleProps) {
  const { reactToMessage } = useSockets();
  const currentUser = useAppSelector(selectCurrentUser);

  const groupedReactions = useMemo(() => {
    const map = new Map<string, { count: number; reactedByMe: boolean }>();
    for (const r of message.reactions ?? []) {
      const existing = map.get(r.emoji) ?? { count: 0, reactedByMe: false };
      existing.count += 1;
      if (currentUser?._id && r.userId === currentUser._id) {
        existing.reactedByMe = true;
      }
      map.set(r.emoji, existing);
    }
    return Array.from(map.entries());
  }, [currentUser?._id, message.reactions]);

  if (message.msgType === "notification") {
    return (
      <div className="flex justify-center my-2">
        <span className="rounded-full border bg-card/85 px-3.5 py-1 text-xs text-muted-foreground shadow-2xs">
          {message.message}
        </span>
      </div>
    );
  }

  const isOutgoing = Boolean(message.isMyMsg);
  const isDeleted = Boolean(
    message.isDeleted || isDeletedChatMessage(message.message)
  );
  const senderLabel = formatDisplayName(
    message.sender?.name,
    message.sender?.mobile
  );
  const hasReactions = !isDeleted && groupedReactions.length > 0;

  return (
    <div
      id={domId}
      className={cn(
        "flex w-full transition-colors duration-500 rounded-xl px-2.5",
        hasReactions ? "pt-0.5 pb-3" : "py-0.5",
        isOutgoing ? "justify-end" : "justify-start"
      )}
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group relative min-w-0 max-w-[85%] sm:max-w-[72%] lg:max-w-[60%] rounded-lg px-3 py-2 text-sm shadow-sm",
              isOutgoing
                ? "bg-bubble-outgoing text-bubble-outgoing-foreground rounded-tr-none"
                : "bg-bubble-incoming text-bubble-incoming-foreground rounded-tl-none"
            )}
          >
            <BubbleTail direction={isOutgoing ? "outgoing" : "incoming"} />

            <MessageHoverDropdown message={message} isDeleted={isDeleted} />

            {!isOutgoing && message.conn_type === "group" && (
              <p
                className={cn(
                  "mb-0.5 text-xs font-semibold truncate",
                  getSenderColorClass(
                    message.sender?.id || message.sender?.mobile
                  )
                )}
              >
                {senderLabel}
              </p>
            )}

            {message.replyFor && (
              <QuotedReplyPreview
                replyFor={message.replyFor}
                onJump={onJumpToReply}
              />
            )}

            {isDeleted ? (
              <div className="flex items-center gap-1.5 italic opacity-70 text-xs py-0.5">
                <BanIcon className="size-3.5 shrink-0" />
                <span>This message was deleted</span>
              </div>
            ) : message.msgType === "image" && message.file ? (
              <ImageMessageContent
                message={message}
                highlightQuery={highlightQuery}
                onOpenImage={onOpenImage}
              />
            ) : message.msgType === "audio" ? (
              <AudioMessagePlayer
                message={message}
                recipientOnline={recipientOnline}
              />
            ) : message.msgType === "file" || (message.msgType === "video" && message.file) ? (
              <FileMessageCard message={message} isOutgoing={isOutgoing} />
            ) : (
              <FormattedMessageText
                text={message.message}
                highlightQuery={highlightQuery}
                className="whitespace-pre-wrap break-words leading-relaxed pr-4"
              />
            )}

            {message.msgType !== "audio" && (
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70 select-none">
                {message.isEdited && !isDeleted && (
                  <span className="italic mr-0.5">edited</span>
                )}
                <span>{formatMessageTime(message.date)}</span>
                {isOutgoing && !isDeleted && (
                  <DeliveryTick
                    sent={Boolean(message.send)}
                    seen={Boolean(message.seen)}
                    status={message.status}
                    recipientOnline={recipientOnline}
                  />
                )}
              </div>
            )}

            {hasReactions && (
              <div
                className={cn(
                  "absolute -bottom-3 flex items-center gap-1 z-10",
                  isOutgoing ? "right-2" : "left-2"
                )}
              >
                {groupedReactions.map(([emoji, info]) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() =>
                      reactToMessage(message, info.reactedByMe ? null : emoji)
                    }
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[11px] leading-none shadow-xs cursor-pointer transition-transform hover:scale-105",
                      info.reactedByMe
                        ? "border-primary/50 bg-primary/15 text-foreground"
                        : "border-border bg-card text-foreground"
                    )}
                  >
                    <span>{emoji}</span>
                    {info.count > 1 && (
                      <span className="text-[10px] font-medium opacity-80">
                        {info.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </ContextMenuTrigger>

        <MessageRightClickMenuContent message={message} isDeleted={isDeleted} />
      </ContextMenu>
    </div>
  );
}

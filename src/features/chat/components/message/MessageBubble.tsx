import { BanIcon } from "lucide-react";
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
import { getSenderColorClass } from "@/lib/constants";
import { cn } from "@/lib/utils/cn";
import { formatMessageTime } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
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
  const isDeleted = isDeletedChatMessage(message.message);
  const senderLabel = formatDisplayName(
    message.sender?.name,
    message.sender?.mobile
  );

  return (
    <div
      id={domId}
      className={cn(
        "flex w-full transition-colors duration-500 rounded-xl px-2.5 py-0.5",
        isOutgoing ? "justify-end" : "justify-start"
      )}
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group relative max-w-[85%] sm:max-w-[72%] lg:max-w-[60%] rounded-lg px-3 py-2 text-sm shadow-sm",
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
            ) : message.msgType === "file" ? (
              <FileMessageCard message={message} />
            ) : (
              <FormattedMessageText
                text={message.message}
                highlightQuery={highlightQuery}
                className="whitespace-pre-wrap break-words leading-relaxed pr-4"
              />
            )}

            {message.msgType !== "audio" && (
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70 select-none">
                <span>{formatMessageTime(message.date)}</span>
                {isOutgoing && !isDeleted && (
                  <DeliveryTick
                    sent={Boolean(message.send)}
                    seen={Boolean(message.seen)}
                    recipientOnline={recipientOnline}
                  />
                )}
              </div>
            )}
          </div>
        </ContextMenuTrigger>

        <MessageRightClickMenuContent message={message} isDeleted={isDeleted} />
      </ContextMenu>
    </div>
  );
}

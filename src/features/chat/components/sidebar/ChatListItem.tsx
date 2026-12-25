import {
  BanIcon,
  FileTextIcon,
  ImageIcon,
  MicIcon,
  PhoneIncomingIcon,
} from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { DeliveryTick } from "@/features/chat/components/message/DeliveryTick";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import {
  formatCappedCount,
  isDeletedChatMessage,
} from "@/features/chat/utils/messageParser";
import { cn } from "@/lib/utils/cn";
import { formatSidebarTimestamp } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";
import { selectTypingByRoom } from "@/store/selectors";
import type { ChatConnection, ChatMessage } from "@/types/models";

interface ChatListItemProps {
  connection: ChatConnection;
  isActive: boolean;
  isIncomingCall?: boolean;
  onSelect: (connection: ChatConnection) => void;
}

function LastMessagePreview({
  lastMessage,
  isGroup,
}: {
  lastMessage: ChatMessage | null;
  isGroup: boolean;
}) {
  if (!lastMessage) {
    return (
      <span className="italic opacity-75">
        {isGroup ? "Group created — say hello!" : "Tap to start chatting"}
      </span>
    );
  }

  if (isDeletedChatMessage(lastMessage.message)) {
    return (
      <span className="inline-flex items-center gap-1 italic">
        <BanIcon className="size-3 shrink-0" />
        This message was deleted
      </span>
    );
  }

  switch (lastMessage.msgType) {
    case "image":
      return (
        <span className="inline-flex items-center gap-1">
          <ImageIcon className="size-3.5 shrink-0" />
          Photo
        </span>
      );
    case "audio":
      return (
        <span className="inline-flex items-center gap-1">
          <MicIcon className="size-3.5 shrink-0" />
          Voice message
        </span>
      );
    case "file":
      return (
        <span className="inline-flex items-center gap-1">
          <FileTextIcon className="size-3.5 shrink-0" />
          {lastMessage.message || "Document"}
        </span>
      );
    default:
      return <span className="truncate">{lastMessage.message}</span>;
  }
}

export function ChatListItem({
  connection,
  isActive,
  isIncomingCall = false,
  onSelect,
}: ChatListItemProps) {
  const displayName = formatDisplayName(connection.display_name);
  const lastMsg = connection.lastMessage;
  const isDeleted = Boolean(lastMsg?.isDeleted || isDeletedChatMessage(lastMsg?.message));
  const isGroup = connection.conn_type === "group";
  const typingByRoom = useAppSelector(selectTypingByRoom);
  const isTyping = (typingByRoom[connection.room_id]?.length ?? 0) > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(connection)}
      className={cn(
        "group relative w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer outline-none focus-visible:bg-accent/70",
        isActive ? "bg-accent text-accent-foreground" : "hover:bg-muted/65"
      )}
    >
      <UserAvatar
        src={connection.profile}
        name={displayName}
        size="lg"
        isGroup={isGroup}
        isOnline={!isGroup && Boolean(connection.online_status)}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-[15px] font-medium leading-snug text-foreground">
            {displayName}
          </h3>
          <span
            className={cn(
              "shrink-0 text-[11px] tabular-nums",
              connection.unreadCount > 0
                ? "text-primary font-semibold"
                : "text-muted-foreground"
            )}
          >
            {formatSidebarTimestamp(lastMsg?.date ?? connection.createdAt)}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1 text-xs text-muted-foreground truncate">
            {isTyping ? (
              <span className="text-emerald-500 font-medium truncate">
                typing...
              </span>
            ) : (
              <>
                {lastMsg?.isMyMsg && !isDeleted && (
                  <DeliveryTick
                    sent={Boolean(lastMsg.send)}
                    seen={Boolean(lastMsg.seen)}
                    status={lastMsg.status}
                    recipientOnline={Boolean(connection.online_status)}
                    className="shrink-0"
                  />
                )}
                <div className="truncate">
                  <LastMessagePreview lastMessage={lastMsg} isGroup={isGroup} />
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isIncomingCall && (
              <Badge variant="emerald" className="animate-pulse gap-1 px-1.5">
                <PhoneIncomingIcon className="size-3" />
                Ring
              </Badge>
            )}
            {connection.unreadCount > 0 && (
              <Badge className="h-5 min-w-5 px-1.5 text-[11px]">
                {formatCappedCount(
                  connection.unreadCount,
                  CHAT_UI_CONSTANTS.UNREAD_BADGE_CAP
                )}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

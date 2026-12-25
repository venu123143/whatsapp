import {
  BanIcon,
  Code2Icon,
  FileAudioIcon,
  FileTextIcon,
  FileVideoIcon,
  ImageIcon,
  MicIcon,
  PhoneIncomingIcon,
} from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { CHAT_MESSAGE_MARKERS, CHAT_UI_CONSTANTS } from "@/constants/constant";
import {
  formatCappedCount,
  formatMessagePreviewText,
  isDeletedChatMessage,
  truncateText,
} from "@/features/chat/utils/messageParser";
import { cn } from "@/lib/utils/cn";
import { formatSidebarTimestamp } from "@/lib/utils/date";
import { getFileDescriptor, getFileExtension, hasKnownFileMatch } from "@/lib/utils/file";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";
import { selectTypingByRoom } from "@/store/selectors";
import type { ChatConnection, LastMessagePreview as LastMessagePreviewType } from "@/types/models";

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
  lastMessage: LastMessagePreviewType | null;
  isGroup: boolean;
}) {
  if (!lastMessage || (!lastMessage.message && !lastMessage._id)) {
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

  if (lastMessage.message === CHAT_MESSAGE_MARKERS.IMAGE_DEFAULT_TEXT) {
    return (
      <span className="inline-flex items-center gap-1">
        <ImageIcon className="size-3.5 shrink-0" />
        Photo
      </span>
    );
  }

  if (lastMessage.message === CHAT_MESSAGE_MARKERS.AUDIO_DEFAULT_TEXT) {
    return (
      <span className="inline-flex items-center gap-1">
        <MicIcon className="size-3.5 shrink-0" />
        Voice message
      </span>
    );
  }

  const trimmed = lastMessage.message?.trim() ?? "";
  if (
    trimmed &&
    !/\s/.test(trimmed) &&
    (getFileExtension(trimmed) || /^(README|LICENSE|CHANGELOG)$/.test(trimmed)) &&
    hasKnownFileMatch({ name: trimmed })
  ) {
    const desc = getFileDescriptor({ name: trimmed });
    const FileIcon =
      desc.kind === "audio"
        ? FileAudioIcon
        : desc.kind === "video"
        ? FileVideoIcon
        : desc.kind === "image"
        ? ImageIcon
        : FileTextIcon;
    return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-1">
        <FileIcon className={cn("size-3.5 shrink-0", desc.iconColorClass)} />
        <span className="truncate">
          {truncateText(trimmed, CHAT_UI_CONSTANTS.LAST_MESSAGE_PREVIEW_MAX_LENGTH)}
        </span>
      </span>
    );
  }

  const formatted = formatMessagePreviewText(lastMessage.message);
  if (formatted.isCode) {
    return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-1">
        <Code2Icon className="size-3.5 shrink-0 text-emerald-500" />
        <span className="truncate font-mono text-[11px]">
          {truncateText(formatted.text, CHAT_UI_CONSTANTS.LAST_MESSAGE_PREVIEW_MAX_LENGTH)}
        </span>
      </span>
    );
  }

  return (
    <span className="block truncate">
      {truncateText(formatted.text, CHAT_UI_CONSTANTS.LAST_MESSAGE_PREVIEW_MAX_LENGTH)}
    </span>
  );
}

export function ChatListItem({
  connection,
  isActive,
  isIncomingCall = false,
  onSelect,
}: ChatListItemProps) {
  const displayName = formatDisplayName(connection.display_name);
  const lastMsg = connection.lastMessage;
  const isGroup = connection.conn_type === "group";
  const typingByRoom = useAppSelector(selectTypingByRoom);
  const isTyping = (typingByRoom[connection.room_id]?.length ?? 0) > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(connection)}
      className={cn(
        "group relative w-full min-w-0 overflow-hidden flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer outline-none focus-visible:bg-accent/70",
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

      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h3 className="min-w-0 truncate text-[15px] font-medium leading-snug text-foreground">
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

        <div className="mt-0.5 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1 overflow-hidden text-xs text-muted-foreground">
            {isTyping ? (
              <span className="block truncate text-emerald-500 font-medium">
                typing...
              </span>
            ) : (
              <LastMessagePreview lastMessage={lastMsg} isGroup={isGroup} />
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

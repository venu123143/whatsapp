import { useMemo } from "react";
import { ArrowLeftIcon, PhoneIcon, VideoIcon } from "lucide-react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { ChatHeaderActionsMenu } from "@/features/chat/components/header/ChatHeaderActionsMenu";
import { ChatSearchPopover } from "@/features/chat/components/header/ChatSearchPopover";
import { clearCachedRoomMessages } from "@/features/chat/utils/chatMessageCache";
import { formatLastSeen } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomTypingUsers,
  selectInChatSearch,
} from "@/store/selectors";
import {
  clearRoomMessagesLocal,
  setActiveRoomId,
  setInChatSearch,
} from "@/store/slices/chatSlice";
import { setActiveSheet } from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

export function ChatHeader({ connection }: { connection: ChatConnection }) {
  const dispatch = useAppDispatch();
  const { startPeerVideoCall, startPeerAudioCall } = useCallSession();
  const inChatSearch = useAppSelector(selectInChatSearch);
  const typingUsers = useAppSelector(selectActiveRoomTypingUsers);

  const isGroup = connection.conn_type === "group";
  const displayName = formatDisplayName(connection.display_name);
  const isTyping = typingUsers.length > 0;

  const subtitle = useMemo(() => {
    if (isTyping) {
      if (isGroup) {
        const name = typingUsers[0]?.userName || "Someone";
        return typingUsers.length > 1
          ? `${name} and ${typingUsers.length - 1} more typing...`
          : `${name} is typing...`;
      }
      return "typing...";
    }
    if (isGroup) {
      const names = connection.users
        ?.map((u) => formatDisplayName(u.display_name || u.name, u.phoneNumber))
        .join(", ");
      return names || `${connection.users?.length ?? 0} members`;
    }
    if (connection.online_status) return "Online";
    const lastSeenText = formatLastSeen(connection.lastSeen);
    return lastSeenText || "Tap for contact info";
  }, [connection.lastSeen, connection.online_status, connection.users, isGroup, isTyping, typingUsers]);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-sidebar-header px-3 sm:px-4 z-10">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <IconButton
          tooltip="Back to chats"
          className="md:hidden shrink-0"
          onClick={() => dispatch(setActiveRoomId(null))}
        >
          <ArrowLeftIcon className="size-5" />
        </IconButton>

        <button
          type="button"
          onClick={() => dispatch(setActiveSheet("contact-info"))}
          className="flex min-w-0 items-center gap-3 text-left rounded-xl px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer outline-none"
        >
          <UserAvatar
            src={connection.profile}
            name={displayName}
            size="md"
            isGroup={isGroup}
            isOnline={!isGroup && Boolean(connection.online_status)}
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </h2>
            <p className="truncate text-xs text-muted-foreground max-w-[180px] sm:max-w-xs md:max-w-md">
              {isTyping || (!isGroup && connection.online_status) ? (
                <span className="text-emerald-500 font-medium">{subtitle}</span>
              ) : (
                subtitle
              )}
            </p>
          </div>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {!isGroup && (
          <>
            <IconButton
              tooltip="Start Voice Call"
              onClick={() => void startPeerAudioCall(connection)}
            >
              <PhoneIcon className="size-4" />
            </IconButton>
            <IconButton
              tooltip="Start Video Call"
              onClick={() => void startPeerVideoCall(connection)}
            >
              <VideoIcon className="size-4.5" />
            </IconButton>
          </>
        )}

        <ChatSearchPopover
          value={inChatSearch}
          onChange={(val) => dispatch(setInChatSearch(val))}
        />

        <ChatHeaderActionsMenu
          isGroup={isGroup}
          onOpenInfo={() => dispatch(setActiveSheet("contact-info"))}
          onClearView={() => {
            clearCachedRoomMessages(connection.room_id);
            dispatch(clearRoomMessagesLocal(connection.room_id));
          }}
          onCloseChat={() => dispatch(setActiveRoomId(null))}
        />
      </div>
    </header>
  );
}

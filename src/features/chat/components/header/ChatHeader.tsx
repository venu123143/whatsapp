import { useMemo } from "react";
import { ArrowLeftIcon, VideoIcon } from "lucide-react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { ChatHeaderActionsMenu } from "@/features/chat/components/header/ChatHeaderActionsMenu";
import { ChatSearchPopover } from "@/features/chat/components/header/ChatSearchPopover";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectInChatSearch } from "@/store/selectors";
import {
  clearRoomMessagesLocal,
  setActiveRoomId,
  setInChatSearch,
} from "@/store/slices/chatSlice";
import { setActiveSheet } from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

export function ChatHeader({ connection }: { connection: ChatConnection }) {
  const dispatch = useAppDispatch();
  const { startPeerVideoCall } = useCallSession();
  const inChatSearch = useAppSelector(selectInChatSearch);

  const isGroup = connection.conn_type === "group";
  const displayName = formatDisplayName(connection.display_name);

  const subtitle = useMemo(() => {
    if (isGroup) {
      const names = connection.users
        ?.map((u) => formatDisplayName(u.display_name || u.name, u.phoneNumber))
        .join(", ");
      return names || `${connection.users?.length ?? 0} members`;
    }
    return connection.online_status ? "Online" : "Tap for contact info";
  }, [connection.online_status, connection.users, isGroup]);

  return (
    <header className="flex h-15 shrink-0 items-center justify-between gap-2 border-b bg-sidebar-header px-2 sm:px-4 z-10">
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
          className="flex min-w-0 items-center gap-3 text-left rounded-xl py-1 pr-2 hover:bg-muted/50 transition-colors cursor-pointer outline-none"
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
              {!isGroup && connection.online_status ? (
                <span className="text-emerald-500 font-medium">Online</span>
              ) : (
                subtitle
              )}
            </p>
          </div>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {!isGroup && (
          <IconButton
            tooltip="Start Video Call"
            onClick={() => void startPeerVideoCall(connection)}
          >
            <VideoIcon className="size-4.5" />
          </IconButton>
        )}

        <ChatSearchPopover
          value={inChatSearch}
          onChange={(val) => dispatch(setInChatSearch(val))}
        />

        <ChatHeaderActionsMenu
          isGroup={isGroup}
          onOpenInfo={() => dispatch(setActiveSheet("contact-info"))}
          onClearView={() =>
            dispatch(clearRoomMessagesLocal(connection.room_id))
          }
          onCloseChat={() => dispatch(setActiveRoomId(null))}
        />
      </div>
    </header>
  );
}

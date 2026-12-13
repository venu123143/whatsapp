import { useMemo } from "react";
import {
  ArrowLeftIcon,
  EraserIcon,
  InfoIcon,
  MoreVerticalIcon,
  SearchIcon,
  VideoIcon,
  XCircleIcon,
} from "lucide-react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { IconButton } from "@/components/shared/IconButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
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
  const inChatSearch = useAppSelector((s) => s.chat.inChatSearch);

  const displayName = formatDisplayName(connection.display_name);

  const subtitle = useMemo(() => {
    if (connection.conn_type === "group") {
      const names = connection.users
        ?.map((u) => formatDisplayName(u.display_name || u.name, u.phoneNumber))
        .join(", ");
      return names || `${connection.users?.length ?? 0} members`;
    }
    return connection.online_status ? "Online" : "Tap for contact info";
  }, [connection]);

  return (
    <header className="flex h-15 shrink-0 items-center justify-between gap-2 border-b bg-sidebar-header px-2 sm:px-4 z-10">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Mobile Back Button */}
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
            isGroup={connection.conn_type === "group"}
            isOnline={
              connection.conn_type === "onetoone" &&
              Boolean(connection.online_status)
            }
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </h2>
            <p className="truncate text-xs text-muted-foreground max-w-[180px] sm:max-w-xs md:max-w-md">
              {connection.conn_type === "onetoone" && connection.online_status ? (
                <span className="text-emerald-500 font-medium">Online</span>
              ) : (
                subtitle
              )}
            </p>
          </div>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {connection.conn_type === "onetoone" && (
          <IconButton
            tooltip="Start Video Call"
            onClick={() => void startPeerVideoCall(connection)}
          >
            <VideoIcon className="size-4.5" />
          </IconButton>
        )}

        {/* Search in Conversation Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <IconButton
              tooltip="Search in chat"
              variant={inChatSearch ? "secondary" : "ghost"}
            >
              <SearchIcon className="size-4.5" />
            </IconButton>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-2.5">
            <SearchInput
              value={inChatSearch}
              onChange={(val) => dispatch(setInChatSearch(val))}
              placeholder="Find messages in this chat..."
              autoFocus
            />
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton tooltip="Conversation options">
              <MoreVerticalIcon className="size-4.5" />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => dispatch(setActiveSheet("contact-info"))}
            >
              <InfoIcon className="size-4" />
              {connection.conn_type === "group" ? "Group Info" : "Contact Info"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                dispatch(clearRoomMessagesLocal(connection.room_id))
              }
            >
              <EraserIcon className="size-4" />
              Clear Chat View
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => dispatch(setActiveRoomId(null))}
            >
              <XCircleIcon className="size-4" />
              Close Chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

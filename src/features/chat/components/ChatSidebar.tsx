import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellIcon,
  CircleDotIcon,
  LogOutIcon,
  MessageSquarePlusIcon,
  MessagesSquareIcon,
  MoonIcon,
  MoreVerticalIcon,
  PhoneCallIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { IconButton } from "@/components/shared/IconButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatListItem } from "@/features/chat/components/ChatListItem";
import { ChatListSkeleton } from "@/features/chat/components/ChatListSkeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useAppDispatch, useAppSelector } from "@/store";
import { logoutThunk } from "@/store/slices/authSlice";
import {
  setActiveRoomId,
  setChatSearch,
  setFilterTab,
  type ChatFilterTab,
} from "@/store/slices/chatSlice";
import {
   setActiveSheet,
  setNotificationsEnabled,
} from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

export function ChatSidebar() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { checkRoomOnlineStatus, emitSeenForRoom } = useSockets();

  const {
    connections,
    activeRoomId,
    chatSearch,
    filterTab,
    chatsLoading,
  } = useAppSelector((s) => s.chat);
  const incomingCall = useAppSelector((s) => s.auth.incomingCall);
  const notificationsEnabled = useAppSelector((s) => s.ui.notificationsEnabled);

  const debouncedQuery = useDebounce(chatSearch, 150);

  const unreadRoomsCount = useMemo(
    () => connections.filter((c) => c.unreadCount > 0).length,
    [connections]
  );

  const filteredConnections = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return connections.filter((conn) => {
      if (filterTab === "unread" && conn.unreadCount <= 0) return false;
      if (filterTab === "groups" && conn.conn_type !== "group") return false;
      if (!q) return true;
      const matchesName = conn.display_name?.toLowerCase().includes(q);
      const matchesLastMsg = conn.lastMessage?.message?.toLowerCase().includes(q);
      return Boolean(matchesName || matchesLastMsg);
    });
  }, [connections, debouncedQuery, filterTab]);

  const handleSelectRoom = (room: ChatConnection) => {
    dispatch(setActiveRoomId(room.room_id));
    checkRoomOnlineStatus(room);
    if (room.unreadCount > 0) {
      emitSeenForRoom(room);
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-sidebar select-none pb-16 md:pb-0">
      {/* Top Header */}
      <header className="flex h-15 shrink-0 items-center justify-between px-4 border-b bg-sidebar-header">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-lg font-bold tracking-tight text-foreground">
            Chats
          </h1>
          {connections.length > 0 && (
            <Badge variant="secondary" className="text-[11px]">
              {connections.length}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1">
          <IconButton
            tooltip="New Chat"
            onClick={() => dispatch(setActiveSheet("new-chat"))}
          >
            <MessageSquarePlusIcon className="size-4.5" />
          </IconButton>

          <IconButton
            tooltip="New Group"
            onClick={() => dispatch(setActiveSheet("create-group"))}
          >
            <UsersIcon className="size-4.5" />
          </IconButton>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton tooltip="Menu">
                <MoreVerticalIcon className="size-4.5" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => dispatch(setActiveSheet("profile"))}
              >
                <UserIcon className="size-4" />
                Profile & Account
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => dispatch(setActiveSheet("create-group"))}
              >
                <UsersIcon className="size-4" />
                Create New Group
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/status")}>
                <CircleDotIcon className="size-4" />
                Status Updates
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/calls")}>
                <PhoneCallIcon className="size-4" />
                Calls Hub
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem onClick={toggleTheme}>
                {resolvedTheme === "dark" ? (
                  <SunIcon className="size-4" />
                ) : (
                  <MoonIcon className="size-4" />
                )}
                {resolvedTheme === "dark" ? "Light Mode" : "Dark Mode"}
              </DropdownMenuItem>

              <div
                onClick={(e) => {
                  e.preventDefault();
                  dispatch(setNotificationsEnabled(!notificationsEnabled));
                }}
                className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <BellIcon className="size-4 text-muted-foreground" />
                  Sound Alerts
                </span>
                <Switch
                  checked={notificationsEnabled}
                  onCheckedChange={(checked) =>
                    dispatch(setNotificationsEnabled(checked))
                  }
                />
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                onClick={() => void dispatch(logoutThunk())}
              >
                <LogOutIcon className="size-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Search & Filter Tabs */}
      <div className="space-y-2.5 px-3.5 py-2.5 border-b bg-sidebar">
        <SearchInput
          value={chatSearch}
          onChange={(val) => dispatch(setChatSearch(val))}
          placeholder="Search chats or messages..."
        />

        <Tabs
          value={filterTab}
          onValueChange={(val) => dispatch(setFilterTab(val as ChatFilterTab))}
        >
          <TabsList className="w-full grid grid-cols-3 h-8">
            <TabsTrigger value="all" className="text-xs">
              All
            </TabsTrigger>
            <TabsTrigger value="unread" className="text-xs gap-1">
              Unread
              {unreadRoomsCount > 0 && (
                <span className="rounded-full bg-primary/20 text-primary px-1.5 text-[10px] font-bold">
                  {unreadRoomsCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="groups" className="text-xs">
              Groups
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Conversation List */}
      <ScrollArea className="flex-1">
        {chatsLoading ? (
          <ChatListSkeleton rows={9} />
        ) : filteredConnections.length === 0 ? (
          <EmptyState
            icon={<MessagesSquareIcon className="size-6" />}
            title={
              chatSearch || filterTab !== "all"
                ? "No matching conversations"
                : "No conversations yet"
            }
            description={
              chatSearch || filterTab !== "all"
                ? "Try clearing your search filter or switching tabs."
                : "Start a private chat or create a group with your contacts."
            }
            actionLabel={
              chatSearch || filterTab !== "all"
                ? "Reset Filters"
                : "Start New Chat"
            }
            onAction={() => {
              if (chatSearch || filterTab !== "all") {
                dispatch(setChatSearch(""));
                dispatch(setFilterTab("all"));
              } else {
                dispatch(setActiveSheet("new-chat"));
              }
            }}
            className="mt-10"
          />
        ) : (
          <div className="flex flex-col">
            {filteredConnections.map((conn) => (
              <ChatListItem
                key={conn.room_id}
                connection={conn}
                isActive={conn.room_id === activeRoomId}
                isIncomingCall={
                  incomingCall.active && incomingCall.roomId === conn.room_id
                }
                onSelect={handleSelectRoom}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

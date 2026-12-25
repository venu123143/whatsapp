import { useNavigate } from "react-router-dom";
import {
  BellIcon,
  CircleDotIcon,
  LogOutIcon,
  MessageSquarePlusIcon,
  MoonIcon,
  MoreVerticalIcon,
  PhoneCallIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { IconButton } from "@/components/shared/IconButton";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectNotificationsEnabled } from "@/store/selectors";
import { logoutThunk } from "@/store/slices/authSlice";
import {
  setActiveSheet,
  setNotificationsEnabled,
} from "@/store/slices/uiSlice";

export function ChatSidebarHeader({ totalChats }: { totalChats: number }) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { resolvedTheme, toggleTheme } = useTheme();
  const notificationsEnabled = useAppSelector(selectNotificationsEnabled);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4 bg-sidebar">
      <div className="flex items-center gap-2.5">
        <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
          Chats
        </h1>
        {totalChats > 0 && (
          <Badge
            variant="secondary"
            className="h-5 rounded-full bg-primary/12 px-2 text-[11px] font-semibold text-primary tabular-nums"
          >
            {totalChats}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-0.5">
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
  );
}

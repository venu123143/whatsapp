import { useLocation, useNavigate } from "react-router-dom";
import {
  CircleDotIcon,
  LaptopIcon,
  MessageSquarePlusIcon,
  MessageSquareTextIcon,
  MoonIcon,
  PhoneCallIcon,
  SunIcon,
  UserIcon,
} from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { useSockets } from "@/app/providers/SocketProvider";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomId,
  selectCurrentUser,
  selectHasUnviewedStories,
  selectUnreadChatsCount,
} from "@/store/selectors";
import { setActiveSheet } from "@/store/slices/uiSlice";

export function AppNavRail() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { isChatConnected } = useSockets();

  const user = useAppSelector(selectCurrentUser);
  const activeRoomId = useAppSelector(selectActiveRoomId);
  const totalUnreadChats = useAppSelector(selectUnreadChatsCount);
  const hasUnviewedStories = useAppSelector(selectHasUnviewedStories);

  const isChatsRoute = location.pathname === "/";
  const isStatusRoute = location.pathname.startsWith("/status");
  const isCallsRoute = location.pathname.startsWith("/calls");

  // Hide mobile bottom bar while inside an active conversation on mobile
  const hideMobileBar = isChatsRoute && Boolean(activeRoomId);

  return (
    <>
      {/* Desktop & Tablet Vertical Navigation Rail */}
      <aside className="hidden md:flex h-full w-16 shrink-0 flex-col items-center justify-between border-r border-border/60 bg-rail py-3.5 select-none z-20">
        <div className="flex flex-col items-center gap-2.5">
          {/* Chats */}
          <div className="relative">
            <IconButton
              tooltip="Chats"
              tooltipSide="right"
              size="icon-lg"
              variant={isChatsRoute ? "secondary" : "ghost"}
              className={cn(
                "rounded-xl",
                isChatsRoute && "bg-primary/15 text-primary hover:bg-primary/20"
              )}
              onClick={() => navigate("/")}
            >
              <MessageSquareTextIcon className="size-5" />
            </IconButton>
            {totalUnreadChats > 0 && (
              <Badge className="pointer-events-none absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[10px]">
                {totalUnreadChats > 99 ? "99+" : totalUnreadChats}
              </Badge>
            )}
          </div>

          {/* Status / Stories */}
          <div className="relative">
            <IconButton
              tooltip="Status Updates"
              tooltipSide="right"
              size="icon-lg"
              variant={isStatusRoute ? "secondary" : "ghost"}
              className={cn(
                "rounded-xl",
                isStatusRoute && "bg-primary/15 text-primary hover:bg-primary/20"
              )}
              onClick={() => navigate("/status")}
            >
              <CircleDotIcon className="size-5" />
            </IconButton>
            {hasUnviewedStories && (
              <span className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-rail" />
            )}
          </div>

          {/* Calls Hub */}
          <IconButton
            tooltip="Calls Hub"
            tooltipSide="right"
            size="icon-lg"
            variant={isCallsRoute ? "secondary" : "ghost"}
            className={cn(
              "rounded-xl",
              isCallsRoute && "bg-primary/15 text-primary hover:bg-primary/20"
            )}
            onClick={() => navigate("/calls")}
          >
            <PhoneCallIcon className="size-5" />
          </IconButton>

          <div className="my-1 h-px w-6 bg-border/80" />

          {/* Quick New Chat */}
          <IconButton
            tooltip="New Chat or Group"
            tooltipSide="right"
            size="icon-lg"
            className="rounded-xl text-muted-foreground hover:text-foreground"
            onClick={() => {
              if (!isChatsRoute) navigate("/");
              dispatch(setActiveSheet("new-chat"));
            }}
          >
            <MessageSquarePlusIcon className="size-5" />
          </IconButton>
        </div>

        {/* Bottom Controls: Connection Status, Theme, Profile */}
        <div className="flex flex-col items-center gap-3">
          <div
            title={
              isChatConnected
                ? "Real-time socket connected"
                : "Reconnecting to chat server..."
            }
            className="flex items-center justify-center"
          >
            <span
              className={cn(
                "size-2 rounded-full transition-colors",
                isChatConnected ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
              )}
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                tooltip="Appearance"
                tooltipSide="right"
                size="icon"
              >
                {resolvedTheme === "dark" ? (
                  <MoonIcon className="size-4" />
                ) : (
                  <SunIcon className="size-4" />
                )}
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="end" className="w-40">
              <DropdownMenuLabel>Appearance</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={theme}
                onValueChange={(val) =>
                  setTheme(val as "light" | "dark" | "system")
                }
              >
                <DropdownMenuRadioItem value="light">
                  <SunIcon className="size-3.5" />
                  Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">
                  <MoonIcon className="size-3.5" />
                  Dark
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">
                  <LaptopIcon className="size-3.5" />
                  System
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            title="Your Profile"
            onClick={() => dispatch(setActiveSheet("profile"))}
            className="rounded-full focus-visible:ring-2 focus-visible:ring-ring outline-none cursor-pointer"
          >
            <UserAvatar
              src={user?.profile}
              name={user?.name || user?.mobile}
              size="sm"
              isOnline={isChatConnected}
            />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      {!hideMobileBar && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t bg-card/95 backdrop-blur-md px-2 pt-1.5 pb-safe"
        >
          <button
            type="button"
            onClick={() => navigate("/")}
            className={cn(
              "relative flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer",
              isChatsRoute
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                isChatsRoute && "bg-primary/15"
              )}
            >
              <MessageSquareTextIcon className="size-4" />
            </div>
            <span>Chats</span>
            {totalUnreadChats > 0 && (
              <Badge className="absolute top-0.5 right-3 h-4 min-w-4 px-1 text-[10px]">
                {totalUnreadChats}
              </Badge>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate("/status")}
            className={cn(
              "relative flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer",
              isStatusRoute
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                isStatusRoute && "bg-primary/15"
              )}
            >
              <CircleDotIcon className="size-4" />
            </div>
            <span>Updates</span>
            {hasUnviewedStories && (
              <span className="absolute top-1.5 right-6 size-2 rounded-full bg-primary" />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate("/calls")}
            className={cn(
              "flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer",
              isCallsRoute
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                isCallsRoute && "bg-primary/15"
              )}
            >
              <PhoneCallIcon className="size-4" />
            </div>
            <span>Calls</span>
          </button>

          <button
            type="button"
            onClick={() => dispatch(setActiveSheet("profile"))}
            className="flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <div className="flex h-7 w-12 items-center justify-center">
              {user?.profile ? (
                <UserAvatar
                  src={user.profile}
                  name={user.name || user.mobile}
                  size="xs"
                />
              ) : (
                <UserIcon className="size-4" />
              )}
            </div>
            <span>Profile</span>
          </button>
        </nav>
      )}
    </>
  );
}

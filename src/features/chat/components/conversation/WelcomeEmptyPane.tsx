import { useNavigate } from "react-router-dom";
import {
  LockIcon,
  MessageSquarePlusIcon,
  MessageSquareTextIcon,
  PhoneCallIcon,
  UsersIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/store";
import { setActiveSheet } from "@/store/slices/uiSlice";

export function WelcomeEmptyPane() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  return (
    <div className="flex h-full w-full flex-col items-center justify-center chat-wallpaper p-8 text-center select-none">
      <div className="max-w-md space-y-6 rounded-3xl border bg-card/85 backdrop-blur-md p-8 shadow-lg">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-xs">
          <MessageSquareTextIcon className="size-8" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            WhatsApp Web Workspace
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Select a conversation from the sidebar, start a new direct message,
            create a group, or jump into a live WebRTC video call.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button
            size="sm"
            onClick={() => dispatch(setActiveSheet("new-chat"))}
            className="rounded-full"
          >
            <MessageSquarePlusIcon className="size-4" />
            New Chat
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => dispatch(setActiveSheet("create-group"))}
            className="rounded-full"
          >
            <UsersIcon className="size-4" />
            New Group
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate("/calls")}
            className="rounded-full"
          >
            <PhoneCallIcon className="size-4" />
            Calls Hub
          </Button>
        </div>

        <div className="pt-2">
          <Badge
            variant="outline"
            className="gap-1.5 text-muted-foreground font-normal"
          >
            <LockIcon className="size-3 text-primary" />
            Secured with rolling HttpOnly session cookies
          </Badge>
        </div>
      </div>
    </div>
  );
}

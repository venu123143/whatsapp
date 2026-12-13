import {
  EraserIcon,
  InfoIcon,
  MoreVerticalIcon,
  XCircleIcon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatHeaderActionsMenuProps {
  isGroup: boolean;
  onOpenInfo: () => void;
  onClearView: () => void;
  onCloseChat: () => void;
}

export function ChatHeaderActionsMenu({
  isGroup,
  onOpenInfo,
  onClearView,
  onCloseChat,
}: ChatHeaderActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton tooltip="Conversation options">
          <MoreVerticalIcon className="size-4.5" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onOpenInfo}>
          <InfoIcon className="size-4" />
          {isGroup ? "Group Info" : "Contact Info"}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onClearView}>
          <EraserIcon className="size-4" />
          Clear Chat View
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onCloseChat}>
          <XCircleIcon className="size-4" />
          Close Chat
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

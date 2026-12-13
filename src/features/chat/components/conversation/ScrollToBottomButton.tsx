import { ChevronDownIcon } from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { Badge } from "@/components/ui/badge";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";
import { formatCappedCount } from "@/features/chat/utils/messageParser";

interface ScrollToBottomButtonProps {
  visible: boolean;
  unreadBelowCount: number;
  onClick: () => void;
}

export function ScrollToBottomButton({
  visible,
  unreadBelowCount,
  onClick,
}: ScrollToBottomButtonProps) {
  if (!visible) return null;

  return (
    <div className="absolute right-4 sm:right-6 bottom-4 z-20 animate-in fade-in-0 zoom-in-90 slide-in-from-bottom-2 duration-150">
      <div className="relative">
        <IconButton
          tooltip="Scroll to bottom"
          tooltipSide="left"
          variant="outline"
          size="icon-lg"
          onClick={onClick}
          className="size-10 rounded-full border-border/80 bg-card/95 text-muted-foreground hover:text-foreground hover:bg-accent shadow-lg backdrop-blur-xs"
        >
          <ChevronDownIcon className="size-5" />
        </IconButton>

        {unreadBelowCount > 0 && (
          <Badge className="pointer-events-none absolute -top-1.5 -right-1 h-5 min-w-5 px-1.5 text-[10px] shadow-sm">
            {formatCappedCount(
              unreadBelowCount,
              CHAT_UI_CONSTANTS.UNREAD_BADGE_CAP
            )}
          </Badge>
        )}
      </div>
    </div>
  );
}

import { XIcon } from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { formatDisplayName } from "@/lib/utils/phone";
import type { ChatMessage } from "@/types/models";

interface ReplyPreviewBannerProps {
  replyingTo: ChatMessage;
  onDismiss: () => void;
}

export function ReplyPreviewBanner({
  replyingTo,
  onDismiss,
}: ReplyPreviewBannerProps) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 pt-2.5 pb-1 animate-in slide-in-from-bottom-2 duration-150">
      <div className="flex-1 rounded-xl border-l-4 border-primary bg-muted/70 px-3 py-1.5 min-w-0">
        <p className="text-xs font-semibold text-primary truncate">
          {replyingTo.isMyMsg
            ? "You"
            : formatDisplayName(
                replyingTo.sender?.name,
                replyingTo.sender?.mobile
              )}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {replyingTo.message}
        </p>
      </div>
      <IconButton tooltip="Cancel reply" size="icon-sm" onClick={onDismiss}>
        <XIcon className="size-4" />
      </IconButton>
    </div>
  );
}

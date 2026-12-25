import {
  ChevronDownIcon,
  CopyIcon,
  PencilIcon,
  ReplyIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";
import { useAppDispatch } from "@/store";
import {
  setDeletingMessage,
  setEditingMessage,
  setReplyingTo,
} from "@/store/slices/chatSlice";
import type { ChatMessage } from "@/types/models";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"] as const;

function useMessageMenuCapabilities(message: ChatMessage, isDeleted: boolean) {
  const dispatch = useAppDispatch();
  const { reactToMessage } = useSockets();
  const isOutgoing = Boolean(message.isMyMsg);
  const canCopy = message.msgType === "text" && Boolean(message.message);
  const canEdit =
    isOutgoing && !isDeleted && message.msgType === "text" && Boolean(message._id);
  const canDelete = !isDeleted && Boolean(message._id);
  const canReact = !isDeleted && Boolean(message._id);

  const onReply = () => dispatch(setReplyingTo(message));
  const onEdit = () => dispatch(setEditingMessage(message));
  const onDelete = () => dispatch(setDeletingMessage(message));
  const onReact = (emoji: string) => reactToMessage(message, emoji);
  const onCopy = () => {
    if (!message.message) return;
    void navigator.clipboard.writeText(message.message);
    toast.success("Copied to clipboard");
  };

  return {
    isOutgoing,
    canCopy,
    canEdit,
    canDelete,
    canReact,
    onReply,
    onEdit,
    onDelete,
    onReact,
    onCopy,
  };
}

function QuickReactionRow({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-0.5 px-1.5 py-1">
      {QUICK_REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onReact(emoji)}
          className="flex size-7 items-center justify-center rounded-full text-sm transition-transform hover:scale-125 hover:bg-muted cursor-pointer"
          aria-label={`React with ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

export function MessageHoverDropdown({
  message,
  isDeleted,
}: {
  message: ChatMessage;
  isDeleted: boolean;
}) {
  const {
    isOutgoing,
    canCopy,
    canEdit,
    canDelete,
    canReact,
    onReply,
    onEdit,
    onDelete,
    onReact,
    onCopy,
  } = useMessageMenuCapabilities(message, isDeleted);

  if (isDeleted) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Message actions"
          className={cn(
            "absolute top-1.5 right-1.5 z-10 flex size-6 items-center justify-center rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer",
            isOutgoing
              ? "bg-bubble-outgoing/90 hover:bg-black/15"
              : "bg-bubble-incoming/90 hover:bg-muted"
          )}
        >
          <ChevronDownIcon className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={isOutgoing ? "end" : "start"}
        className="w-52"
      >
        {canReact && (
          <>
            <QuickReactionRow onReact={onReact} />
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onClick={onReply}>
          <ReplyIcon className="size-4" />
          Reply
        </DropdownMenuItem>
        {canCopy && (
          <DropdownMenuItem onClick={onCopy}>
            <CopyIcon className="size-4" />
            Copy
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem onClick={onEdit}>
            <PencilIcon className="size-4" />
            Edit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2Icon className="size-4" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MessageRightClickMenuContent({
  message,
  isDeleted,
}: {
  message: ChatMessage;
  isDeleted: boolean;
}) {
  const {
    canCopy,
    canEdit,
    canDelete,
    canReact,
    onReply,
    onEdit,
    onDelete,
    onReact,
    onCopy,
  } = useMessageMenuCapabilities(message, isDeleted);

  if (isDeleted) return null;

  return (
    <ContextMenuContent className="w-52">
      {canReact && (
        <>
          <QuickReactionRow onReact={onReact} />
          <ContextMenuSeparator />
        </>
      )}
      <ContextMenuItem onClick={onReply}>
        <ReplyIcon />
        Reply
      </ContextMenuItem>
      {canCopy && (
        <ContextMenuItem onClick={onCopy}>
          <CopyIcon />
          Copy Text
        </ContextMenuItem>
      )}
      {canEdit && (
        <ContextMenuItem onClick={onEdit}>
          <PencilIcon />
          Edit Message
        </ContextMenuItem>
      )}
      {canDelete && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={onDelete}>
            <Trash2Icon />
            Delete Message
          </ContextMenuItem>
        </>
      )}
    </ContextMenuContent>
  );
}

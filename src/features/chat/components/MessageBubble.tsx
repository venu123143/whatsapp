import {
  BanIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  PencilIcon,
  ReplyIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AudioMessagePlayer } from "@/features/chat/components/AudioMessagePlayer";
import { DeliveryTick } from "@/features/chat/components/DeliveryTick";
import { getSenderColorClass } from "@/lib/constants/rtcConfig";
import { cn } from "@/lib/utils/cn";
import { formatMessageTime } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch } from "@/store";
import {
  setDeletingMessage,
  setEditingMessage,
  setReplyingTo,
} from "@/store/slices/chatSlice";
import type { ChatMessage } from "@/types/models";

interface MessageBubbleProps {
  message: ChatMessage;
  domId: string;
  recipientOnline?: boolean;
  highlightQuery?: string;
  onJumpToReply: (replyId: string) => void;
  onOpenImage: (message: ChatMessage) => void;
}

function renderLinkifiedText(text: string, highlightQuery?: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);

  return parts.map((part, idx) => {
    if (urlRegex.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-current/60 underline-offset-2 hover:opacity-80 break-all font-medium"
        >
          {part}
        </a>
      );
    }

    if (highlightQuery && highlightQuery.trim().length > 0) {
      const q = highlightQuery.trim();
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const subParts = part.split(new RegExp(`(${escaped})`, "gi"));
      return (
        <span key={idx}>
          {subParts.map((sub, subIdx) =>
            sub.toLowerCase() === q.toLowerCase() ? (
              <mark
                key={subIdx}
                className="rounded-xs bg-amber-400/50 text-inherit px-0.5"
              >
                {sub}
              </mark>
            ) : (
              sub
            )
          )}
        </span>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

export function MessageBubble({
  message,
  domId,
  recipientOnline = false,
  highlightQuery,
  onJumpToReply,
  onOpenImage,
}: MessageBubbleProps) {
  const dispatch = useAppDispatch();

  if (message.msgType === "notification") {
    return (
      <div className="flex justify-center my-2">
        <span className="rounded-full border bg-card/85 px-3.5 py-1 text-xs text-muted-foreground shadow-2xs">
          {message.message}
        </span>
      </div>
    );
  }

  const isOutgoing = Boolean(message.isMyMsg);
  const isDeleted = message.message?.includes("This message is deleted");
  const canEdit =
    isOutgoing && !isDeleted && message.msgType === "text" && Boolean(message._id);
  const canDelete = isOutgoing && !isDeleted && Boolean(message._id);

  const senderLabel = formatDisplayName(
    message.sender?.name,
    message.sender?.mobile
  );

  const handleCopy = () => {
    if (!message.message) return;
    void navigator.clipboard.writeText(message.message);
    toast.success("Copied to clipboard");
  };

  return (
    <div
      id={domId}
      className={cn(
        "flex w-full transition-colors duration-500 rounded-xl px-1 py-0.5",
        isOutgoing ? "justify-end" : "justify-start"
      )}
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className={cn(
              "group relative max-w-[85%] sm:max-w-[72%] lg:max-w-[60%] rounded-2xl px-3 py-2 text-sm shadow-xs",
              isOutgoing
                ? "bg-bubble-outgoing text-bubble-outgoing-foreground rounded-tr-xs"
                : "bg-bubble-incoming text-bubble-incoming-foreground rounded-tl-xs border border-border/40"
            )}
          >
            {/* Hover Quick Actions Menu */}
            {!isDeleted && (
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
                  className="w-40"
                >
                  <DropdownMenuItem
                    onClick={() => dispatch(setReplyingTo(message))}
                  >
                    <ReplyIcon className="size-4" />
                    Reply
                  </DropdownMenuItem>
                  {message.msgType === "text" && (
                    <DropdownMenuItem onClick={handleCopy}>
                      <CopyIcon className="size-4" />
                      Copy
                    </DropdownMenuItem>
                  )}
                  {canEdit && (
                    <DropdownMenuItem
                      onClick={() => dispatch(setEditingMessage(message))}
                    >
                      <PencilIcon className="size-4" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => dispatch(setDeletingMessage(message))}
                      >
                        <Trash2Icon className="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Group Sender Name */}
            {!isOutgoing && message.conn_type === "group" && (
              <p
                className={cn(
                  "mb-0.5 text-xs font-semibold truncate",
                  getSenderColorClass(message.sender?.id || message.sender?.mobile)
                )}
              >
                {senderLabel}
              </p>
            )}

            {/* Quoted Reply Block */}
            {message.replyFor && (
              <button
                type="button"
                onClick={() => onJumpToReply(message.replyFor!.id)}
                className="mb-1.5 flex w-full flex-col rounded-lg border-l-4 border-primary bg-black/10 dark:bg-black/25 px-2.5 py-1.5 text-left text-xs transition-opacity hover:opacity-85 cursor-pointer"
              >
                <span className="font-semibold text-primary truncate">
                  {message.replyFor.name || "Quoted Message"}
                </span>
                <span className="line-clamp-2 opacity-80">
                  {message.replyFor.message}
                </span>
              </button>
            )}

            {/* Body by Message Type */}
            {isDeleted ? (
              <div className="flex items-center gap-1.5 italic opacity-70 text-xs py-0.5">
                <BanIcon className="size-3.5 shrink-0" />
                <span>This message was deleted</span>
              </div>
            ) : message.msgType === "image" && message.file ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onOpenImage(message)}
                  className="block overflow-hidden rounded-xl cursor-zoom-in"
                >
                  <img
                    src={message.file}
                    alt="Shared media"
                    loading="lazy"
                    className="max-h-80 w-full max-w-xs sm:max-w-sm object-cover transition-transform duration-200 hover:scale-[1.015]"
                  />
                </button>
                {message.message && message.message !== "image" && (
                  <p className="whitespace-pre-wrap break-words pt-0.5">
                    {renderLinkifiedText(message.message, highlightQuery)}
                  </p>
                )}
              </div>
            ) : message.msgType === "audio" ? (
              <AudioMessagePlayer
                message={message}
                recipientOnline={recipientOnline}
              />
            ) : message.msgType === "file" ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black/10 dark:bg-black/20 p-2.5 min-w-[210px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                    <FileTextIcon className="size-4.5" />
                  </div>
                  <span className="truncate text-xs font-medium">
                    {message.message || "Attachment"}
                  </span>
                </div>
                {message.file && (
                  <a
                    href={message.file}
                    download={message.message || "document"}
                    className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <DownloadIcon className="size-4" />
                  </a>
                )}
              </div>
            ) : (
              <p className="whitespace-pre-wrap break-words leading-relaxed pr-4">
                {renderLinkifiedText(message.message, highlightQuery)}
              </p>
            )}

            {/* Timestamp & Delivery Status (Audio renders its own bottom bar) */}
            {message.msgType !== "audio" && (
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-70 select-none">
                <span>{formatMessageTime(message.date)}</span>
                {isOutgoing && !isDeleted && (
                  <DeliveryTick
                    sent={Boolean(message.send)}
                    seen={Boolean(message.seen)}
                    recipientOnline={recipientOnline}
                  />
                )}
              </div>
            )}
          </div>
        </ContextMenuTrigger>

        {/* Right-Click Context Menu */}
        {!isDeleted && (
          <ContextMenuContent className="w-44">
            <ContextMenuItem onClick={() => dispatch(setReplyingTo(message))}>
              <ReplyIcon />
              Reply
            </ContextMenuItem>
            {message.msgType === "text" && (
              <ContextMenuItem onClick={handleCopy}>
                <CopyIcon />
                Copy Text
              </ContextMenuItem>
            )}
            {canEdit && (
              <ContextMenuItem
                onClick={() => dispatch(setEditingMessage(message))}
              >
                <PencilIcon />
                Edit Message
              </ContextMenuItem>
            )}
            {canDelete && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem
                  variant="destructive"
                  onClick={() => dispatch(setDeletingMessage(message))}
                >
                  <Trash2Icon />
                  Delete Message
                </ContextMenuItem>
              </>
            )}
          </ContextMenuContent>
        )}
      </ContextMenu>
    </div>
  );
}

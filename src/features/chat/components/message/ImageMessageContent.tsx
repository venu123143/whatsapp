import { useState } from "react";
import { ImageOffIcon } from "lucide-react";
import { FormattedMessageText } from "@/features/chat/components/message/FormattedMessageText";
import { CHAT_MESSAGE_MARKERS } from "@/constants/constant";
import type { ChatMessage } from "@/types/models";

interface ImageMessageContentProps {
  message: ChatMessage;
  highlightQuery?: string;
  onOpenImage: (message: ChatMessage) => void;
}

export function ImageMessageContent({
  message,
  highlightQuery,
  onOpenImage,
}: ImageMessageContentProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!message.file) return null;

  const hasCaption =
    Boolean(message.message) &&
    message.message !== CHAT_MESSAGE_MARKERS.IMAGE_DEFAULT_TEXT;

  return (
    <div className="space-y-1">
      {failed ? (
        <div className="flex h-40 w-64 flex-col items-center justify-center gap-1.5 rounded-xl bg-black/10 dark:bg-white/10 text-xs opacity-75">
          <ImageOffIcon className="size-6" />
          <span>Unable to load image</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onOpenImage(message)}
          className="relative block overflow-hidden rounded-xl cursor-zoom-in bg-black/10 dark:bg-white/10 min-h-24 min-w-40"
        >
          {!loaded && (
            <div className="absolute inset-0 animate-pulse bg-muted/60" />
          )}
          <img
            src={message.file}
            alt={hasCaption ? message.message : "Shared media"}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className="max-h-80 w-full max-w-xs sm:max-w-sm object-cover transition-transform duration-200 hover:scale-[1.015]"
          />
        </button>
      )}
      {hasCaption && (
        <FormattedMessageText
          text={message.message}
          highlightQuery={highlightQuery}
          className="whitespace-pre-wrap break-words pt-0.5"
        />
      )}
    </div>
  );
}

import { FormattedMessageText } from "@/features/chat/components/message/FormattedMessageText";
import { CHAT_MESSAGE_MARKERS } from "@/features/chat/constants/chat.constants";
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
  if (!message.file) return null;

  const hasCaption =
    Boolean(message.message) &&
    message.message !== CHAT_MESSAGE_MARKERS.IMAGE_DEFAULT_TEXT;

  return (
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

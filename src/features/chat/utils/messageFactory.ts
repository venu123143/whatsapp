import { CHAT_MESSAGE_MARKERS } from "@/features/chat/constants/chat.constants";
import { formatDisplayName } from "@/lib/utils/phone";
import type {
  ChatConnection,
  ChatMessage,
  MessageType,
  ReplyReference,
  User,
} from "@/types/models";

export function buildReplyReference(
  replyingTo: ChatMessage | null
): ReplyReference | null {
  if (!replyingTo) return null;
  return {
    id: replyingTo._id ?? replyingTo.date,
    message: replyingTo.message,
    name: formatDisplayName(
      replyingTo.sender?.name,
      replyingTo.sender?.mobile
    ),
  };
}

interface CreateOptimisticMessageParams {
  connection: Pick<ChatConnection, "room_id" | "conn_type">;
  sender: User;
  msgType: Exclude<MessageType, "notification">;
  text?: string;
  file?: string | null;
  replyingTo?: ChatMessage | null;
}

/**
 * Single factory for creating client-side optimistic `ChatMessage` payloads
 * across text, photo, camera, voice note, and document flows.
 */
export function createOptimisticChatMessage({
  connection,
  sender,
  msgType,
  text,
  file = null,
  replyingTo = null,
}: CreateOptimisticMessageParams): ChatMessage {
  const defaultBody =
    msgType === "image"
      ? CHAT_MESSAGE_MARKERS.IMAGE_DEFAULT_TEXT
      : msgType === "audio"
      ? CHAT_MESSAGE_MARKERS.AUDIO_DEFAULT_TEXT
      : "";

  return {
    clientTempId: `temp-${msgType}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    room_id: connection.room_id,
    message: text?.trim() || defaultBody,
    date: new Date().toISOString(),
    msgType,
    conn_type: connection.conn_type,
    file,
    isMyMsg: true,
    seen: false,
    send: false,
    replyFor: buildReplyReference(replyingTo),
    sender: {
      id: sender._id,
      name: sender.name,
      mobile: sender.mobile,
      profile: sender.profile,
    },
  };
}

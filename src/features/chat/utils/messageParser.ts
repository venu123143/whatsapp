import { CHAT_MESSAGE_MARKERS } from "@/constants/constant";
import type { ChatMessage } from "@/types/models";

export type MessageTextToken =
  | { type: "link"; value: string }
  | { type: "highlight"; value: string }
  | { type: "text"; value: string };

export function isDeletedChatMessage(messageText?: string | null): boolean {
  return Boolean(
    messageText?.includes(CHAT_MESSAGE_MARKERS.DELETED_SUBSTRING)
  );
}

export function getMessageDomId(message: Pick<ChatMessage, "_id" | "date">): string {
  return `msg-${message._id || message.date}`;
}

export function getMessageStableKey(
  message: Pick<ChatMessage, "_id" | "clientTempId" | "date">,
  index: number
): string {
  return message._id || message.clientTempId || `${message.date}-${index}`;
}

export function formatCappedCount(count: number, cap: number): string {
  return count > cap ? `${cap}+` : String(count);
}

/**
 * Collapses newlines/excess whitespace into a single line and truncates cleanly
 * at `maxLength` characters with an ellipsis suffix.
 */
export function truncateText(
  text: string,
  maxLength: number,
  suffix = "..."
): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}${suffix}`;
}

function escapeRegExp(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Pure text tokenizer splitting raw message bodies into URLs, search highlights, and plain text.
 */
export function tokenizeMessageText(
  text: string,
  highlightQuery?: string
): MessageTextToken[] {
  if (!text) return [];

  const tokens: MessageTextToken[] = [];
  const parts = text.split(CHAT_MESSAGE_MARKERS.URL_REGEX);
  const cleanQuery = highlightQuery?.trim() ?? "";
  const highlightRegex = cleanQuery
    ? new RegExp(`(${escapeRegExp(cleanQuery)})`, "gi")
    : null;

  for (const part of parts) {
    if (!part) continue;

    if (/^https?:\/\/[^\s]+$/.test(part)) {
      tokens.push({ type: "link", value: part });
      continue;
    }

    if (highlightRegex) {
      const subParts = part.split(highlightRegex);
      for (const sub of subParts) {
        if (!sub) continue;
        if (sub.toLowerCase() === cleanQuery.toLowerCase()) {
          tokens.push({ type: "highlight", value: sub });
        } else {
          tokens.push({ type: "text", value: sub });
        }
      }
      continue;
    }

    tokens.push({ type: "text", value: part });
  }

  return tokens;
}

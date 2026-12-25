import { CHAT_MESSAGE_MARKERS } from "@/constants/constant";
import type { ChatMessage } from "@/types/models";

export type InlineMessageToken =
  | { type: "text"; value: string }
  | { type: "highlight"; value: string }
  | { type: "link"; value: string }
  | { type: "inlineCode"; value: string }
  | { type: "bold"; children: InlineMessageToken[] }
  | { type: "italic"; children: InlineMessageToken[] }
  | { type: "strike"; children: InlineMessageToken[] };

export type MessageBlockToken =
  | { type: "codeBlock"; language: string; value: string }
  | { type: "inline"; children: InlineMessageToken[] };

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

/**
 * Produces a clean single-line sidebar preview for formatted messages/code blocks.
 */
export function formatMessagePreviewText(text: string): {
  text: string;
  isCode: boolean;
} {
  if (!text) return { text: "", isCode: false };
  const codeBlockMatch = /```([a-zA-Z0-9_-]*)\r?\n?([\s\S]*?)```/.exec(text);
  const startsWithCode = Boolean(codeBlockMatch && codeBlockMatch.index === 0);

  const stripped = text
    .replace(/```[a-zA-Z0-9_-]*\r?\n?([\s\S]*?)```/g, (_m, body: string) => body.trim() || "Code snippet")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*([^\n]+?)\*\*/g, "$1")
    .replace(/\*([^\s*\n](?:[^\n]*?[^\s*\n])?)\*/g, "$1")
    .replace(/~~([^\n]+?)~~/g, "$1")
    .replace(/~([^\s~\n](?:[^\n]*?[^\s~\n])?)~/g, "$1")
    .replace(/(^|[\s(])_([^\s_\n](?:[^\n]*?[^\s_\n])?)_(?=$|[\s).,!?:;])/g, "$1$2");

  return {
    text: stripped.replace(/\s+/g, " ").trim(),
    isCode: startsWithCode,
  };
}

function escapeRegExp(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenizeHighlights(text: string, highlightQuery?: string): InlineMessageToken[] {
  if (!text) return [];
  const cleanQuery = highlightQuery?.trim() ?? "";
  if (!cleanQuery) return [{ type: "text", value: text }];

  const regex = new RegExp(`(${escapeRegExp(cleanQuery)})`, "gi");
  const result: InlineMessageToken[] = [];
  for (const part of text.split(regex)) {
    if (!part) continue;
    if (part.toLowerCase() === cleanQuery.toLowerCase()) {
      result.push({ type: "highlight", value: part });
    } else {
      result.push({ type: "text", value: part });
    }
  }
  return result;
}

const FENCED_CODE_REGEX = /```([a-zA-Z0-9_+#.-]*)[ \t]*\r?\n?([\s\S]*?)```/g;

// Ordered from highest-precedence tokens (`inlineCode`, `link`) to formatting markers.
const INLINE_TOKEN_REGEX =
  /(`[^`\n]+`)|(https?:\/\/[^\s]+)|(\*\*(?=\S)[\s\S]*?\S\*\*)|(\*(?=\S)[^*\n]*?\S\*|\*(?=[^\s*])\S\*)|(~~(?=\S)[\s\S]*?\S~~)|(~(?=\S)[^~\n]*?\S~|~(?=[^\s~])\S~)|((?:^|(?<=[\s(\[*~]))_(?=\S)[^_\n]*?\S_(?=$|[\s).,!?:;\]*~])|(?:^|(?<=[\s(\[*~]))_(?=[^\s_])\S_(?=$|[\s).,!?:;\]*~]))/g;

function tokenizeInline(
  text: string,
  highlightQuery?: string,
  depth = 0
): InlineMessageToken[] {
  if (!text) return [];
  if (depth > 4) return tokenizeHighlights(text, highlightQuery);

  const tokens: InlineMessageToken[] = [];
  const regex = new RegExp(INLINE_TOKEN_REGEX.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(...tokenizeHighlights(text.slice(lastIndex, match.index), highlightQuery));
    }

    const [
      fullMatch,
      inlineCodeMatch,
      linkMatch,
      doubleBoldMatch,
      singleBoldMatch,
      doubleStrikeMatch,
      singleStrikeMatch,
      italicMatch,
    ] = match;

    if (inlineCodeMatch) {
      tokens.push({ type: "inlineCode", value: inlineCodeMatch.slice(1, -1) });
    } else if (linkMatch) {
      tokens.push({ type: "link", value: linkMatch });
    } else if (doubleBoldMatch) {
      tokens.push({
        type: "bold",
        children: tokenizeInline(doubleBoldMatch.slice(2, -2), highlightQuery, depth + 1),
      });
    } else if (singleBoldMatch) {
      tokens.push({
        type: "bold",
        children: tokenizeInline(singleBoldMatch.slice(1, -1), highlightQuery, depth + 1),
      });
    } else if (doubleStrikeMatch) {
      tokens.push({
        type: "strike",
        children: tokenizeInline(doubleStrikeMatch.slice(2, -2), highlightQuery, depth + 1),
      });
    } else if (singleStrikeMatch) {
      tokens.push({
        type: "strike",
        children: tokenizeInline(singleStrikeMatch.slice(1, -1), highlightQuery, depth + 1),
      });
    } else if (italicMatch) {
      tokens.push({
        type: "italic",
        children: tokenizeInline(italicMatch.slice(1, -1), highlightQuery, depth + 1),
      });
    } else {
      tokens.push(...tokenizeHighlights(fullMatch, highlightQuery));
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(...tokenizeHighlights(text.slice(lastIndex), highlightQuery));
  }

  return tokens;
}

/**
 * Parses a message string into top-level blocks (`codeBlock` fenced by triple backticks
 * and `inline` rich text supporting bold, italic, strikethrough, inline code, links,
 * and search highlights).
 */
export function parseMessageBlocks(
  text: string,
  highlightQuery?: string
): MessageBlockToken[] {
  if (!text) return [];

  const blocks: MessageBlockToken[] = [];
  const regex = new RegExp(FENCED_CODE_REGEX.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const before = text.slice(lastIndex, match.index);
      if (before) {
        blocks.push({ type: "inline", children: tokenizeInline(before, highlightQuery) });
      }
    }

    const language = (match[1] ?? "").trim().toLowerCase();
    const rawBody = (match[2] ?? "").replace(/^\r?\n/, "").replace(/\r?\n$/, "");
    blocks.push({ type: "codeBlock", language, value: rawBody });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    const rest = text.slice(lastIndex);
    if (rest) {
      blocks.push({ type: "inline", children: tokenizeInline(rest, highlightQuery) });
    }
  }

  return blocks;
}

/**
 * Kept for any simple link/highlight-only consumers.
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

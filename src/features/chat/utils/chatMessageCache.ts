import type { InfiniteData } from "@tanstack/react-query";
import type { RoomMessagesResponse } from "@/lib/api/services/chatApi";
import { queryClient } from "@/lib/query/queryClient";
import { queryKeys } from "@/lib/query/queryKeys";
import type {
  ChatMessage,
  MessageReaction,
} from "@/types/models";

export type RoomMessagesCacheData = InfiniteData<
  RoomMessagesResponse,
  string | undefined
>;

/**
 * Flattens React Query infinite pages into a chronologically ordered (oldest -> newest)
 * deduplicated list of messages. `pages[0]` holds the newest batch.
 */
export function flattenRoomMessages(
  data?: RoomMessagesCacheData
): ChatMessage[] {
  if (!data?.pages?.length) return [];
  const chronologicalPages = [...data.pages].reverse();
  const seenKeys = new Set<string>();
  const result: ChatMessage[] = [];

  for (const page of chronologicalPages) {
    for (const msg of page?.data ?? []) {
      const dedupeKey = msg._id || msg.clientTempId;
      if (dedupeKey) {
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);
      }
      result.push(msg);
    }
  }

  return result;
}

function updateRoomCache(
  roomId: string,
  updater: (data: RoomMessagesCacheData) => RoomMessagesCacheData
) {
  const key = queryKeys.chat.messages(roomId);
  if (!queryClient.getQueryData<RoomMessagesCacheData>(key)) return;
  queryClient.setQueryData<RoomMessagesCacheData>(key, (current) =>
    current ? updater(current) : current
  );
}

export function upsertCachedRoomMessage(roomId: string, incoming: ChatMessage) {
  updateRoomCache(roomId, (current) => {
    let matched = false;
    const nextPages = current.pages.map((page) => {
      const idx = page.data.findIndex(
        (m) =>
          (incoming._id && m._id === incoming._id) ||
          (incoming.clientTempId && m.clientTempId === incoming.clientTempId)
      );
      if (idx === -1) return page;
      matched = true;
      const nextData = [...page.data];
      nextData[idx] = { ...nextData[idx], ...incoming };
      return { ...page, data: nextData };
    });

    if (matched) {
      return { ...current, pages: nextPages };
    }

    if (nextPages.length === 0) return current;
    const [newest, ...rest] = nextPages;
    return {
      ...current,
      pages: [{ ...newest, data: [...newest.data, incoming] }, ...rest],
    };
  });
}

export function patchCachedRoomMessage(roomId: string, updated: ChatMessage) {
  if (!updated._id) return;
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.map((m) =>
        m._id === updated._id ? { ...m, ...updated } : m
      ),
    })),
  }));
}

export function removeCachedRoomMessage(roomId: string, messageId: string) {
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.filter((m) => m._id !== messageId),
    })),
  }));
}

export function applyCachedMessagesSeen(
  roomId: string,
  messageIds: string[],
  seenBy: string,
  seenAt: string
) {
  const idSet = new Set(messageIds);
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.map((m) => {
        const match =
          m.isMyMsg && (idSet.size === 0 || (m._id && idSet.has(m._id)));
        if (!match) return m;
        const seenSet = new Set(m.seenBy ?? []);
        if (seenBy) seenSet.add(seenBy);
        return {
          ...m,
          seen: true,
          status: "read" as const,
          seenAt,
          seenBy: Array.from(seenSet),
        };
      }),
    })),
  }));
}

export function applyCachedMessagesDelivered(
  roomId: string,
  messageIds: string[],
  deliveredAt: string
) {
  if (!messageIds.length) return;
  const idSet = new Set(messageIds);
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.map((m) =>
        m._id && idSet.has(m._id)
          ? {
              ...m,
              deliveredAt,
              status: m.seen ? ("read" as const) : ("delivered" as const),
            }
          : m
      ),
    })),
  }));
}

export function applyCachedMessageReaction(
  roomId: string,
  messageId: string,
  reactions: MessageReaction[]
) {
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.map((m) =>
        m._id === messageId ? { ...m, reactions } : m
      ),
    })),
  }));
}

export function markCachedIncomingSeen(roomId: string) {
  updateRoomCache(roomId, (current) => ({
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      data: page.data.map((m) =>
        !m.isMyMsg && !m.seen
          ? { ...m, seen: true, status: "read" as const }
          : m
      ),
    })),
  }));
}

export function clearCachedRoomMessages(roomId: string) {
  updateRoomCache(roomId, (current) => ({
    pages: current.pages.slice(0, 1).map((page) => ({
      ...page,
      data: [],
      pagination: { ...page.pagination, nextCursor: null, hasMore: false },
    })),
    pageParams: current.pageParams.slice(0, 1),
  }));
}

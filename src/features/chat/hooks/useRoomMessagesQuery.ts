import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { flattenRoomMessages } from "@/features/chat/utils/chatMessageCache";
import { chatApi } from "@/lib/api/services/chatApi";
import { queryKeys } from "@/lib/query/queryKeys";

const MESSAGES_PAGE_SIZE = 30;

/**
 * Cursor-paginated messages query for a single chat room.
 * `staleTime: Infinity` + `refetchOnMount: false` guarantees reopening a chat
 * serves straight from React Query cache with zero redundant network requests.
 * Real-time Socket.IO events keep the cached pages up to date.
 */
export function useRoomMessagesQuery(roomId: string | null) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.chat.messages(roomId ?? "__none__"),
    initialPageParam: undefined as string | undefined,
    enabled: Boolean(roomId),
    queryFn: ({ pageParam }) =>
      chatApi.getRoomMessages(roomId as string, {
        cursor: pageParam,
        limit: MESSAGES_PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore
        ? lastPage.pagination.nextCursor ?? undefined
        : undefined,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const messages = useMemo(
    () => flattenRoomMessages(query.data),
    [query.data]
  );

  const imageItems = useMemo(
    () =>
      messages
        .filter((m) => m.msgType === "image" && Boolean(m.file))
        .map((m) => ({
          url: m.file as string,
          caption: m.date,
          timestamp: m.date,
        })),
    [messages]
  );

  return {
    messages,
    imageItems,
    isLoadingInitial: query.isLoading,
    isFetchingOlder: query.isFetchingNextPage,
    hasMoreOlder: Boolean(query.hasNextPage),
    fetchOlder: query.fetchNextPage,
  };
}

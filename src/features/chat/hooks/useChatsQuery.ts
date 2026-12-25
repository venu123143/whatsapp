import { useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { chatApi } from "@/lib/api/services/chatApi";
import { queryKeys } from "@/lib/query/queryKeys";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/selectors";
import { mergeConnectionsPage, setChatsLoading } from "@/store/slices/chatSlice";

const CHATS_PAGE_SIZE = 20;

/**
 * Loads sidebar chat summaries (lastMessage + metadata only, NO message arrays)
 * using cursor-based pagination cached in React Query.
 */
export function useChatsQuery() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);

  const query = useInfiniteQuery({
    queryKey: queryKeys.chat.chats(),
    initialPageParam: undefined as string | undefined,
    enabled: Boolean(user?._id),
    queryFn: ({ pageParam }) =>
      chatApi.getChats({ cursor: pageParam, limit: CHATS_PAGE_SIZE }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore
        ? lastPage.pagination.nextCursor ?? undefined
        : undefined,
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!user?._id) return;
    dispatch(setChatsLoading(query.isLoading));
  }, [dispatch, query.isLoading, user?._id]);

  useEffect(() => {
    if (!query.data?.pages?.length) return;
    const allItems = query.data.pages.flatMap((page) =>
      Array.isArray(page?.data) ? page.data : []
    );
    dispatch(mergeConnectionsPage(allItems));
  }, [dispatch, query.data]);

  return query;
}

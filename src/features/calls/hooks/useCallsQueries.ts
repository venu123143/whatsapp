import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  callsApi,
  type CreateCallPayload,
} from "@/lib/api/services/callsApi";
import { queryKeys } from "@/lib/query/queryKeys";
import type { CallRecord } from "@/types/models";

const CALL_HISTORY_PAGE_SIZE = 15;

export function useLiveCallsQuery() {
  return useQuery({
    queryKey: queryKeys.calls.live(),
    queryFn: ({ signal }) => callsApi.getLiveCalls(signal, { page: 1, limit: 25 }),
    select: (res): CallRecord[] => (Array.isArray(res?.data) ? res.data : []),
    refetchInterval: 30_000,
  });
}

export function useCallsHistoryQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.calls.history(),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      callsApi.getCallsHistory(signal, {
        page: pageParam,
        limit: CALL_HISTORY_PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore ? lastPage.pagination.page + 1 : undefined,
    select: (data) => ({
      items: data.pages.flatMap((page) =>
        Array.isArray(page?.data) ? page.data : []
      ),
      total: data.pages[0]?.pagination?.total ?? 0,
    }),
  });
}

export function useCreateCallMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCallPayload) => callsApi.createCall(payload),
    onSuccess: (res) => {
      toast.success(res?.message || "Call room created");
      void queryClient.invalidateQueries({ queryKey: queryKeys.calls.live() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to create call room");
    },
  });
}

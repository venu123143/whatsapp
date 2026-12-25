import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api/services/authApi";
import { bindTokenRefreshListeners } from "@/lib/auth/tokenRefreshManager";
import { queryKeys } from "@/lib/query/queryKeys";
import { useAppDispatch } from "@/store";
import {
  sessionExpired,
  setSessionFailed,
  setSessionResolved,
} from "@/store/slices/authSlice";

/**
 * Global session bootstrap powered by React Query.
 * Intentionally omits AbortSignal so React 19 StrictMode double-mounts reuse
 * the single in-flight GET /api/users/me request instead of firing twice.
 */
export function useSessionQuery() {
  const dispatch = useAppDispatch();

  const query = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authApi.getMe(),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    if (query.isSuccess && query.data) {
      dispatch(setSessionResolved(query.data));
    } else if (query.isError && !query.data) {
      dispatch(setSessionFailed());
    }
  }, [dispatch, query.data, query.isError, query.isSuccess]);

  useEffect(() => {
    return bindTokenRefreshListeners(() => {
      dispatch(sessionExpired());
    });
  }, [dispatch]);

  return query;
}

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CONTACTS_CONFIG } from "@/features/contacts/constants/contacts.constants";
import { useDebounce } from "@/hooks/useDebounce";
import { usersApi } from "@/lib/api/services/usersApi";
import { queryKeys } from "@/lib/query/queryKeys";
import { filterUsersByQuery } from "@/lib/utils/user";
import { useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/selectors";
import type { User } from "@/types/models";

interface UseDirectoryUsersOptions {
  /** Fetch only while the consuming UI is visible. */
  enabled: boolean;
  query: string;
  /** `always` refreshes stale cache when opened; `if-empty` keeps loaded directory fresh indefinitely. */
  fetchPolicy?: "always" | "if-empty";
}

const EMPTY_USERS: User[] = [];

/** Loads the user directory via React Query (deduplicated & cached) and filters by debounced search. */
export function useDirectoryUsers({
  enabled,
  query,
  fetchPolicy = "always",
}: UseDirectoryUsersOptions) {
  const currentUser = useAppSelector(selectCurrentUser);
  const debouncedQuery = useDebounce(query, CONTACTS_CONFIG.SEARCH_DEBOUNCE_MS);

  const usersQuery = useQuery({
    queryKey: queryKeys.users.all,
    queryFn: () => usersApi.getAllUsers(),
    enabled: enabled && Boolean(currentUser),
    staleTime: fetchPolicy === "if-empty" ? Infinity : 60_000,
    refetchOnMount: fetchPolicy === "always",
  });

  const users = usersQuery.data ?? EMPTY_USERS;

  const filteredUsers = useMemo(
    () => filterUsersByQuery(users, debouncedQuery),
    [users, debouncedQuery]
  );

  return {
    users,
    filteredUsers,
    /** True only for the first load, so background refreshes don't flash skeletons. */
    isInitialLoading: usersQuery.isLoading && users.length === 0,
  };
}

import { useEffect, useMemo } from "react";
import { CONTACTS_CONFIG } from "@/features/contacts/constants/contacts.constants";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useDebounce } from "@/hooks/useDebounce";
import { filterUsersByQuery } from "@/lib/utils/user";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCurrentUser, selectDirectoryUsers } from "@/store/selectors";
import { fetchDirectoryUsersThunk } from "@/store/slices/chatSlice";

interface UseDirectoryUsersOptions {
  /** Fetch only while the consuming UI is visible. */
  enabled: boolean;
  query: string;
  /** `always` refetches each time `enabled` flips on; `if-empty` reuses a loaded directory. */
  fetchPolicy?: "always" | "if-empty";
}

/** Loads the user directory on demand and returns it filtered by a debounced search query. */
export function useDirectoryUsers({ enabled, query, fetchPolicy = "always" }: UseDirectoryUsersOptions) {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const users = useAppSelector(selectDirectoryUsers);
  const { isLoading } = useActionStatus(fetchDirectoryUsersThunk);

  const debouncedQuery = useDebounce(query, CONTACTS_CONFIG.SEARCH_DEBOUNCE_MS);
  const shouldFetch = enabled && Boolean(currentUser) && (fetchPolicy === "always" || users.length === 0);

  useEffect(() => {
    if (shouldFetch) void dispatch(fetchDirectoryUsersThunk());
  }, [shouldFetch, dispatch]);

  const filteredUsers = useMemo(
    () => filterUsersByQuery(users, debouncedQuery),
    [users, debouncedQuery]
  );

  return {
    users,
    filteredUsers,
    /** True only for the first load, so background refreshes don't flash skeletons. */
    isInitialLoading: isLoading && users.length === 0,
  };
}

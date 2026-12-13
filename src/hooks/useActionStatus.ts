import type { AsyncThunk } from "@reduxjs/toolkit";
import { useAppSelector } from "@/store";

export function useActionStatus<Returned, ThunkArg, Config extends Record<string, unknown>>(
  thunk: AsyncThunk<Returned, ThunkArg, Config>
) {
  const typePrefix = thunk.typePrefix;
  const isLoading = useAppSelector(
    (state) => (state.network.pendingCounts[typePrefix] ?? 0) > 0
  );
  const error = useAppSelector(
    (state) => state.network.errors[typePrefix] ?? null
  );

  return { isLoading, error };
}

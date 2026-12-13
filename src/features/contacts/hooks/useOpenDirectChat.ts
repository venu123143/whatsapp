import { useCallback } from "react";
import { useSockets } from "@/app/providers/SocketProvider";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectConnections } from "@/store/selectors";
import { setActiveRoomId } from "@/store/slices/chatSlice";

/**
 * Focuses the existing 1-on-1 room with a user, or creates it over the socket.
 * Resolves to `true` once a room is active.
 */
export function useOpenDirectChat() {
  const dispatch = useAppDispatch();
  const connections = useAppSelector(selectConnections);
  const { createConnection } = useSockets();

  return useCallback(
    async (userId: string): Promise<boolean> => {
      const existing = connections.find(
        (c) => c.conn_type === "onetoone" && c.users?.some((member) => member._id === userId)
      );
      if (existing) {
        dispatch(setActiveRoomId(existing.room_id));
        return true;
      }
      const result = await createConnection([userId], "onetoone");
      return result.ok;
    },
    [connections, createConnection, dispatch]
  );
}

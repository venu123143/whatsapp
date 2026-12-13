import React, {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Socket } from "socket.io-client";
import { toast } from "sonner";
import { createAuthenticatedSocket } from "@/lib/socket/createSocket";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomId,
  selectCurrentUser,
  selectNotificationsEnabled,
} from "@/store/selectors";
import {
  markRoomMessagesSeen,
  receiveIncomingMessage,
  setAllConnections,
  setChatsLoading,
  setRoomOnlineStatus,
  updateExistingMessage,
  upsertSentMessage,
} from "@/store/slices/chatSlice";
import type {
  ChatConnection,
  ChatMessage,
  ConnectionType,
} from "@/types/models";
import incomingMsgWav from "@/static/incomming_msg.wav";

const CHAT_SOCKET_URL =
  (import.meta.env.VITE_API_SOCKET_URL as string | undefined) ??
  "http://localhost:5052/chat";
const CALLS_SOCKET_URL =
  (import.meta.env.VITE_API_CALLS_URL as string | undefined) ??
  "http://localhost:5052/calls";

interface SocketContextValue {
  chatSocket: Socket | null;
  callsSocket: Socket | null;
  isChatConnected: boolean;
  isCallsConnected: boolean;
  refreshConnections: () => void;
  sendChatMessage: (optimisticMsg: ChatMessage) => void;
  editChatMessage: (
    message: ChatMessage,
    nextText: string
  ) => Promise<void>;
  deleteChatMessage: (message: ChatMessage) => Promise<void>;
  createConnection: (
    userIds: string[],
    connType: ConnectionType,
    connectionInfo?: { conn_name?: string; about?: string; profile?: string } | null
  ) => Promise<{ ok: boolean; error?: string }>;
  checkRoomOnlineStatus: (room: ChatConnection) => void;
  emitSeenForRoom: (room: ChatConnection) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const activeRoomId = useAppSelector(selectActiveRoomId);
  const notificationsEnabled = useAppSelector(selectNotificationsEnabled);

  const [chatSocket, setChatSocket] = useState<Socket | null>(null);
  const [callsSocket, setCallsSocket] = useState<Socket | null>(null);
  const [isChatConnected, setIsChatConnected] = useState(false);
  const [isCallsConnected, setIsCallsConnected] = useState(false);

  const activeRoomIdRef = useRef<string | null>(activeRoomId);
  const notificationsRef = useRef<boolean>(notificationsEnabled);
  const msgAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    notificationsRef.current = notificationsEnabled;
  }, [notificationsEnabled]);

  // Connect both namespaces once per authenticated user._id
  useEffect(() => {
    if (!user?._id) {
      setChatSocket(null);
      setCallsSocket(null);
      setIsChatConnected(false);
      setIsCallsConnected(false);
      return;
    }

    let cancelled = false;
    const openedSockets: Socket[] = [];

    const connectAll = async () => {
      try {
        const chat = await createAuthenticatedSocket(CHAT_SOCKET_URL);
        openedSockets.push(chat);
        if (cancelled) return;
        setChatSocket(chat);
        setIsChatConnected(chat.connected);

        chat.on("connect", () => setIsChatConnected(true));
        chat.on("disconnect", () => setIsChatConnected(false));
      } catch (err) {
        console.error("Chat socket connection failed:", err);
      }

      try {
        const calls = await createAuthenticatedSocket(CALLS_SOCKET_URL);
        openedSockets.push(calls);
        if (cancelled) return;
        setCallsSocket(calls);
        setIsCallsConnected(calls.connected);

        calls.on("connect", () => setIsCallsConnected(true));
        calls.on("disconnect", () => setIsCallsConnected(false));
      } catch (err) {
        console.error("Calls socket connection failed:", err);
      }
    };

    void connectAll();

    return () => {
      cancelled = true;
      openedSockets.forEach((sock) => {
        sock.removeAllListeners();
        sock.close();
      });
      setChatSocket(null);
      setCallsSocket(null);
      setIsChatConnected(false);
      setIsCallsConnected(false);
    };
  }, [user?._id]);

  const refreshConnections = useCallback(() => {
    if (!chatSocket?.connected) return;
    dispatch(setChatsLoading(true));
    chatSocket.emit(
      "get_all_messages",
      "message",
      (ack: { status?: boolean; connections?: ChatConnection[] }) => {
        dispatch(setAllConnections(ack?.connections ?? []));
      }
    );
  }, [chatSocket, dispatch]);

  // Bind real-time chat events cleanly with zero stale closures
  useEffect(() => {
    if (!chatSocket || !isChatConnected) return;

    refreshConnections();

    const handleReceiveMessage = (incoming: ChatMessage) => {
      dispatch(receiveIncomingMessage(incoming));

      if (
        notificationsRef.current &&
        incoming.room_id !== activeRoomIdRef.current
      ) {
        try {
          if (!msgAudioRef.current) {
            msgAudioRef.current = new Audio(incomingMsgWav);
          }
          msgAudioRef.current.currentTime = 0;
          void msgAudioRef.current.play().catch(() => undefined);
        } catch {
          // Autoplay policy may block before user interaction
        }
      }
    };

    const handleUpdateMessage = (updated: ChatMessage) => {
      dispatch(updateExistingMessage(updated));
    };

    const handleDeleteMessage = (deleted: ChatMessage) => {
      dispatch(updateExistingMessage(deleted));
    };

    const handleNewConnection = () => {
      refreshConnections();
    };

    const handleUpdateView = (seenMsg: ChatMessage) => {
      if (seenMsg?.room_id) {
        dispatch(updateExistingMessage({ ...seenMsg, seen: true }));
      }
    };

    chatSocket.on("recieve_message", handleReceiveMessage);
    chatSocket.on("update_msg", handleUpdateMessage);
    chatSocket.on("delete_msg", handleDeleteMessage);
    chatSocket.on("new_connection", handleNewConnection);
    chatSocket.on("update_view", handleUpdateView);

    return () => {
      chatSocket.off("recieve_message", handleReceiveMessage);
      chatSocket.off("update_msg", handleUpdateMessage);
      chatSocket.off("delete_msg", handleDeleteMessage);
      chatSocket.off("new_connection", handleNewConnection);
      chatSocket.off("update_view", handleUpdateView);
    };
  }, [chatSocket, isChatConnected, dispatch, refreshConnections]);

  const sendChatMessage = useCallback(
    (optimisticMsg: ChatMessage) => {
      dispatch(upsertSentMessage(optimisticMsg));

      if (!chatSocket?.connected) {
        toast.error("Reconnecting to chat server...");
        return;
      }

      chatSocket.emit(
        "send_message",
        optimisticMsg,
        (ack: ChatMessage & { error?: string }) => {
          if (ack?.error) {
            toast.error(ack.error);
            return;
          }
          if (ack) {
            dispatch(
              upsertSentMessage({
                ...ack,
                clientTempId: optimisticMsg.clientTempId,
              })
            );
          }
        }
      );
    },
    [chatSocket, dispatch]
  );

  const editChatMessage = useCallback(
    (message: ChatMessage, nextText: string) => {
      return new Promise<void>((resolve) => {
        if (!chatSocket?.connected) {
          toast.error("Socket is disconnected");
          resolve();
          return;
        }
        chatSocket.emit(
          "edit_message",
          { ...message, message: nextText },
          (ack: ChatMessage) => {
            if (ack) {
              dispatch(updateExistingMessage(ack));
            }
            resolve();
          }
        );
      });
    },
    [chatSocket, dispatch]
  );

  const deleteChatMessage = useCallback(
    (message: ChatMessage) => {
      return new Promise<void>((resolve) => {
        if (!chatSocket?.connected) {
          toast.error("Socket is disconnected");
          resolve();
          return;
        }
        chatSocket.emit("delete_message", message, (ack: ChatMessage) => {
          if (ack) {
            dispatch(updateExistingMessage(ack));
          }
          resolve();
        });
      });
    },
    [chatSocket, dispatch]
  );

  const createConnection = useCallback(
    (
      userIds: string[],
      connType: ConnectionType,
      connectionInfo: { conn_name?: string; about?: string; profile?: string } | null = null
    ) => {
      return new Promise<{ ok: boolean; error?: string }>((resolve) => {
        if (!chatSocket?.connected) {
          toast.error("Not connected to chat server");
          resolve({ ok: false, error: "Not connected" });
          return;
        }

        chatSocket.emit(
          "create_connection",
          userIds,
          connType,
          connectionInfo,
          (ack: { success?: string; error?: string }) => {
            if (ack?.error) {
              // If connection already exists, refresh and treat calmly
              if (/already exists/i.test(ack.error)) {
                toast.info("Chat already exists in your conversations");
                refreshConnections();
                resolve({ ok: true });
                return;
              }
              toast.error(ack.error);
              resolve({ ok: false, error: ack.error });
              return;
            }
            if (ack?.success) {
              toast.success(ack.success);
            }
            refreshConnections();
            resolve({ ok: true });
          }
        );
      });
    },
    [chatSocket, refreshConnections]
  );

  const checkRoomOnlineStatus = useCallback(
    (room: ChatConnection) => {
      if (!chatSocket?.connected || !user?._id) return;
      const otherMember =
        room.conn_type === "onetoone"
          ? room.users?.find((u) => u._id !== user._id)
          : undefined;

      chatSocket.emit(
        "online_status",
        {
          room_id: room.room_id,
          user_id: otherMember?._id ?? null,
        },
        (ack: { room_id: string; online_status: boolean }) => {
          if (ack?.room_id) {
            dispatch(setRoomOnlineStatus(ack));
          }
        }
      );
    },
    [chatSocket, dispatch, user?._id]
  );

  const emitSeenForRoom = useCallback(
    (room: ChatConnection) => {
      if (!chatSocket?.connected) return;
      const unreadIncoming = room.messages.filter(
        (m) => !m.seen && !m.isMyMsg
      );
      if (unreadIncoming.length > 0) {
        chatSocket.emit("update_seen", unreadIncoming);
      }
      dispatch(markRoomMessagesSeen(room.room_id));
    },
    [chatSocket, dispatch]
  );

  const value = useMemo<SocketContextValue>(
    () => ({
      chatSocket,
      callsSocket,
      isChatConnected,
      isCallsConnected,
      refreshConnections,
      sendChatMessage,
      editChatMessage,
      deleteChatMessage,
      createConnection,
      checkRoomOnlineStatus,
      emitSeenForRoom,
    }),
    [
      chatSocket,
      callsSocket,
      isChatConnected,
      isCallsConnected,
      refreshConnections,
      sendChatMessage,
      editChatMessage,
      deleteChatMessage,
      createConnection,
      checkRoomOnlineStatus,
      emitSeenForRoom,
    ]
  );

  return <SocketContext value={value}>{children}</SocketContext>;
}

export function useSockets(): SocketContextValue {
  const ctx = use(SocketContext);
  if (!ctx) {
    throw new Error("useSockets must be used within a SocketProvider");
  }
  return ctx;
}

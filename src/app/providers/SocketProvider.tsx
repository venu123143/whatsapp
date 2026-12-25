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
import {
  applyCachedMessageReaction,
  applyCachedMessagesDelivered,
  applyCachedMessagesSeen,
  markCachedIncomingSeen,
  patchCachedRoomMessage,
  removeCachedRoomMessage,
  upsertCachedRoomMessage,
} from "@/features/chat/utils/chatMessageCache";
import { ENV_URLS, SOCKET_EVENTS } from "@/constants/constant";
import { queryClient } from "@/lib/query/queryClient";
import { queryKeys } from "@/lib/query/queryKeys";
import { createAuthenticatedSocket } from "@/lib/socket/createSocket";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveRoomId,
  selectCurrentUser,
  selectNotificationsEnabled,
} from "@/store/selectors";
import {
  applyMessagesDelivered,
  applyUpdateView,
  applyUserPresence,
  markRoomMessagesSeen,
  receiveIncomingMessage,
  removeMessageLocally,
  setRoomOnlineStatus,
  setUserTyping,
  updateExistingMessage,
  upsertSentMessage,
} from "@/store/slices/chatSlice";
import type {
  CallLogUpdatedEventPayload,
  ChatConnection,
  ChatMessage,
  ConnectionType,
  MessageDeliveredEventPayload,
  MessageReactionEventPayload,
  SocketAckResponse,
  UpdateViewEventPayload,
  UserPresenceEventPayload,
  UserTypingEventPayload,
} from "@/types/models";
import incomingMsgWav from "@/static/incomming_msg.wav";

interface SocketContextValue {
  chatSocket: Socket | null;
  callsSocket: Socket | null;
  isChatConnected: boolean;
  isCallsConnected: boolean;
  refreshConnections: () => void;
  sendChatMessage: (optimisticMsg: ChatMessage) => void;
  editChatMessage: (message: ChatMessage, nextText: string) => Promise<void>;
  deleteChatMessage: (
    message: ChatMessage,
    deleteFor?: "everyone" | "me"
  ) => Promise<void>;
  reactToMessage: (message: ChatMessage, emoji: string | null) => void;
  createConnection: (
    userIds: string[],
    connType: ConnectionType,
    connectionInfo?: { conn_name?: string; about?: string; profile?: string } | null
  ) => Promise<{ ok: boolean; error?: string }>;
  checkRoomOnlineStatus: (room: ChatConnection) => void;
  emitSeenForRoom: (roomId: string, unreadIds?: string[]) => void;
  emitTypingStart: (roomId: string) => void;
  emitTypingStop: (roomId: string) => void;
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
        const chat = await createAuthenticatedSocket(ENV_URLS.CHAT_SOCKET);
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
        const calls = await createAuthenticatedSocket(ENV_URLS.CALLS_SOCKET);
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
    void queryClient.invalidateQueries({ queryKey: queryKeys.chat.chats() });
  }, []);

  useEffect(() => {
    if (!chatSocket || !isChatConnected) return;

    const handleReceiveMessage = (incoming: ChatMessage) => {
      upsertCachedRoomMessage(incoming.room_id, incoming);
      dispatch(receiveIncomingMessage(incoming));

      if (incoming._id && incoming.room_id) {
        chatSocket.emit(SOCKET_EVENTS.CHAT.MESSAGE_DELIVERED, {
          room_id: incoming.room_id,
          messageIds: [incoming._id],
        });
      }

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
      patchCachedRoomMessage(updated.room_id, updated);
      dispatch(updateExistingMessage(updated));
    };

    const handleDeleteMessage = (deleted: ChatMessage) => {
      patchCachedRoomMessage(deleted.room_id, deleted);
      dispatch(updateExistingMessage(deleted));
    };

    const handleNewConnection = () => {
      refreshConnections();
    };

    const handleUpdateView = (payload: UpdateViewEventPayload) => {
      if (payload?.room_id && Array.isArray(payload.messageIds)) {
        applyCachedMessagesSeen(
          payload.room_id,
          payload.messageIds,
          payload.seenBy,
          payload.seenAt
        );
        dispatch(applyUpdateView(payload));
      }
    };

    const handleMessagesDelivered = (payload: MessageDeliveredEventPayload) => {
      if (payload?.room_id && Array.isArray(payload.messageIds)) {
        applyCachedMessagesDelivered(
          payload.room_id,
          payload.messageIds,
          payload.deliveredAt
        );
        dispatch(applyMessagesDelivered(payload));
      }
    };

    const handleMessageReaction = (payload: MessageReactionEventPayload) => {
      if (payload?.room_id && payload._id) {
        applyCachedMessageReaction(
          payload.room_id,
          payload._id,
          payload.reactions
        );
      }
    };

    const handleUserTyping = (payload: UserTypingEventPayload) => {
      if (payload?.room_id && payload.userId) {
        dispatch(setUserTyping(payload));
      }
    };

    const handleUserPresence = (payload: UserPresenceEventPayload) => {
      if (payload?.userId) {
        dispatch(applyUserPresence(payload));
      }
    };

    const handleCallLogUpdated = (_payload: CallLogUpdatedEventPayload) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.calls.all });
    };

    chatSocket.on(SOCKET_EVENTS.CHAT.RECEIVE_MESSAGE, handleReceiveMessage);
    chatSocket.on(SOCKET_EVENTS.CHAT.UPDATE_MESSAGE, handleUpdateMessage);
    chatSocket.on(SOCKET_EVENTS.CHAT.DELETED_BROADCAST, handleDeleteMessage);
    chatSocket.on(SOCKET_EVENTS.CHAT.NEW_CONNECTION, handleNewConnection);
    chatSocket.on(SOCKET_EVENTS.CHAT.UPDATE_VIEW, handleUpdateView);
    chatSocket.on(SOCKET_EVENTS.CHAT.MESSAGE_DELIVERED_UPDATE, handleMessagesDelivered);
    chatSocket.on(SOCKET_EVENTS.CHAT.MESSAGE_REACTION, handleMessageReaction);
    chatSocket.on(SOCKET_EVENTS.CHAT.USER_TYPING, handleUserTyping);
    chatSocket.on(SOCKET_EVENTS.CHAT.USER_PRESENCE, handleUserPresence);
    chatSocket.on(SOCKET_EVENTS.CHAT.CALL_LOG_UPDATED, handleCallLogUpdated);

    return () => {
      chatSocket.off(SOCKET_EVENTS.CHAT.RECEIVE_MESSAGE, handleReceiveMessage);
      chatSocket.off(SOCKET_EVENTS.CHAT.UPDATE_MESSAGE, handleUpdateMessage);
      chatSocket.off(SOCKET_EVENTS.CHAT.DELETED_BROADCAST, handleDeleteMessage);
      chatSocket.off(SOCKET_EVENTS.CHAT.NEW_CONNECTION, handleNewConnection);
      chatSocket.off(SOCKET_EVENTS.CHAT.UPDATE_VIEW, handleUpdateView);
      chatSocket.off(SOCKET_EVENTS.CHAT.MESSAGE_DELIVERED_UPDATE, handleMessagesDelivered);
      chatSocket.off(SOCKET_EVENTS.CHAT.MESSAGE_REACTION, handleMessageReaction);
      chatSocket.off(SOCKET_EVENTS.CHAT.USER_TYPING, handleUserTyping);
      chatSocket.off(SOCKET_EVENTS.CHAT.USER_PRESENCE, handleUserPresence);
      chatSocket.off(SOCKET_EVENTS.CHAT.CALL_LOG_UPDATED, handleCallLogUpdated);
    };
  }, [chatSocket, isChatConnected, dispatch, refreshConnections]);

  const sendChatMessage = useCallback(
    (optimisticMsg: ChatMessage) => {
      const normalized = { ...optimisticMsg, status: "sent" as const };
      upsertCachedRoomMessage(normalized.room_id, normalized);
      dispatch(upsertSentMessage(normalized));

      if (!chatSocket?.connected) {
        toast.error("Reconnecting to chat server...");
        return;
      }

      chatSocket.emit(
        SOCKET_EVENTS.CHAT.SEND_MESSAGE,
        optimisticMsg,
        (ack: ChatMessage & { error?: string }) => {
          if (ack?.error) {
            toast.error(ack.error);
            return;
          }
          if (ack) {
            const confirmed = {
              ...ack,
              clientTempId: optimisticMsg.clientTempId,
            };
            upsertCachedRoomMessage(confirmed.room_id, confirmed);
            dispatch(upsertSentMessage(confirmed));
          }
        }
      );
    },
    [chatSocket, dispatch]
  );

  const editChatMessage = useCallback(
    (message: ChatMessage, nextText: string) => {
      return new Promise<void>((resolve) => {
        if (!chatSocket?.connected || !message._id) {
          toast.error("Socket is disconnected");
          resolve();
          return;
        }
        chatSocket.emit(
          SOCKET_EVENTS.CHAT.EDIT_MESSAGE,
          {
            _id: message._id,
            room_id: message.room_id,
            message: nextText,
          },
          (ack: ChatMessage & { error?: string }) => {
            if (ack?.error) {
              toast.error(ack.error);
            } else if (ack?._id) {
              patchCachedRoomMessage(ack.room_id, ack);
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
    (message: ChatMessage, deleteFor: "everyone" | "me" = "everyone") => {
      return new Promise<void>((resolve) => {
        if (!chatSocket?.connected || !message._id) {
          toast.error("Socket is disconnected");
          resolve();
          return;
        }
        chatSocket.emit(
          SOCKET_EVENTS.CHAT.DELETE_MESSAGE,
          {
            _id: message._id,
            room_id: message.room_id,
            deleteFor,
          },
          (ack: ChatMessage & { error?: string }) => {
            if (ack?.error) {
              toast.error(ack.error);
            } else if (deleteFor === "me" && message._id) {
              removeCachedRoomMessage(message.room_id, message._id);
              dispatch(
                removeMessageLocally({
                  room_id: message.room_id,
                  messageId: message._id,
                })
              );
            } else if (ack?._id) {
              patchCachedRoomMessage(ack.room_id, ack);
              dispatch(updateExistingMessage(ack));
            }
            resolve();
          }
        );
      });
    },
    [chatSocket, dispatch]
  );

  const reactToMessage = useCallback(
    (message: ChatMessage, emoji: string | null) => {
      if (!chatSocket?.connected || !message._id) {
        toast.error("Socket is disconnected");
        return;
      }
      chatSocket.emit(
        SOCKET_EVENTS.CHAT.REACT_MESSAGE,
        {
          _id: message._id,
          room_id: message.room_id,
          emoji,
        },
        (ack: SocketAckResponse<MessageReactionEventPayload>) => {
          if (ack?.error) {
            toast.error(ack.error);
          } else if (ack?.data) {
            applyCachedMessageReaction(
              ack.data.room_id,
              ack.data._id,
              ack.data.reactions
            );
          }
        }
      );
    },
    [chatSocket]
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
          SOCKET_EVENTS.CHAT.CREATE_CONNECTION,
          userIds,
          connType,
          connectionInfo,
          (ack: { success?: string; error?: string }) => {
            if (ack?.error) {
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
        SOCKET_EVENTS.CHAT.ONLINE_STATUS,
        {
          room_id: room.room_id,
          user_id: otherMember?._id ?? null,
        },
        (ack: {
          room_id: string;
          online_status: boolean;
          lastSeen?: string | null;
        }) => {
          if (ack?.room_id) {
            dispatch(setRoomOnlineStatus(ack));
          }
        }
      );
    },
    [chatSocket, dispatch, user?._id]
  );

  const emitSeenForRoom = useCallback(
    (roomId: string, unreadIds?: string[]) => {
      if (!roomId) return;
      if (chatSocket?.connected) {
        chatSocket.emit(SOCKET_EVENTS.CHAT.UPDATE_SEEN, {
          room_id: roomId,
          messageIds: unreadIds,
        });
      }
      markCachedIncomingSeen(roomId);
      dispatch(markRoomMessagesSeen(roomId));
    },
    [chatSocket, dispatch]
  );

  const emitTypingStart = useCallback(
    (roomId: string) => {
      if (!chatSocket?.connected || !roomId) return;
      chatSocket.emit(SOCKET_EVENTS.CHAT.TYPING_START, { room_id: roomId });
    },
    [chatSocket]
  );

  const emitTypingStop = useCallback(
    (roomId: string) => {
      if (!chatSocket?.connected || !roomId) return;
      chatSocket.emit(SOCKET_EVENTS.CHAT.TYPING_STOP, { room_id: roomId });
    },
    [chatSocket]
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
      reactToMessage,
      createConnection,
      checkRoomOnlineStatus,
      emitSeenForRoom,
      emitTypingStart,
      emitTypingStop,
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
      reactToMessage,
      createConnection,
      checkRoomOnlineStatus,
      emitSeenForRoom,
      emitTypingStart,
      emitTypingStop,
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

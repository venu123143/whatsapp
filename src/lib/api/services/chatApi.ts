import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  ChatConnection,
  ChatMessage,
  CursorPaginationMeta,
} from "@/types/models";

export interface ChatsListResponse {
  success: boolean;
  data: ChatConnection[];
  pagination: CursorPaginationMeta;
}

export interface RoomMessagesResponse {
  success: boolean;
  room_id: string;
  data: ChatMessage[];
  pagination: CursorPaginationMeta;
}

export interface CursorQueryParams {
  cursor?: string;
  limit?: number;
}

export const chatApi = {
  getChats(params: CursorQueryParams = {}, signal?: AbortSignal) {
    return httpClient.get<ChatsListResponse>(API_ENDPOINTS.CHAT.CHATS, {
      params,
      signal,
    });
  },

  getRoomMessages(
    roomId: string,
    params: CursorQueryParams = {},
    signal?: AbortSignal
  ) {
    return httpClient.get<RoomMessagesResponse>(
      API_ENDPOINTS.CHAT.ROOM_MESSAGES(roomId),
      { params, signal }
    );
  },
};

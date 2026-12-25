import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  CallEndReason,
  CallRecord,
  CallStatus,
  CallTypeInput,
  PaginationMeta,
} from "@/types/models";

export interface CallsListResponse {
  success?: boolean;
  message?: string;
  data: CallRecord[];
  pagination?: PaginationMeta;
}

export interface CreateCallPayload {
  title?: string;
  callType?: CallTypeInput;
  pin?: string;
  roomId?: string;
  isGroupCall?: boolean;
  receivers?: string[];
}

export interface CreateCallResponse {
  success?: boolean;
  message?: string;
  data?: CallRecord;
}

export interface UpdateCallPayload {
  status?: CallStatus;
  userId?: string;
  callDuration?: number;
  endReason?: CallEndReason;
}

export interface CallsQueryParams {
  page?: number;
  limit?: number;
  status?: CallStatus;
}

export const callsApi = {
  getLiveCalls(signal?: AbortSignal, params?: CallsQueryParams) {
    return httpClient.get<CallsListResponse>(API_ENDPOINTS.CALLS.LIVE, {
      signal,
      params,
    });
  },

  getCallsHistory(signal?: AbortSignal, params?: CallsQueryParams) {
    return httpClient.get<CallsListResponse>(API_ENDPOINTS.CALLS.HISTORY, {
      signal,
      params,
    });
  },

  createCall(payload: CreateCallPayload, signal?: AbortSignal) {
    return httpClient.post<CreateCallResponse>(
      API_ENDPOINTS.CALLS.CREATE,
      payload,
      { signal }
    );
  },

  updateCall(id: string, payload: UpdateCallPayload) {
    return httpClient.put<{ success?: boolean; message?: string; data?: CallRecord }>(
      API_ENDPOINTS.CALLS.UPDATE(id),
      payload
    );
  },
};
